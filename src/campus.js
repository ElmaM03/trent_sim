// campus.js: everybody who is walking around at the same time. Browsers talk to each other directly (WebRTC), the free PeerJS service
// only introduces them. The first person on campus relays for the rest and keeps the one running game of Late for Class.
// If that person leaves, the others find each other again and the game carries on, because everyone holds a copy of it.
// With no connection at all you are simply alone on campus: the same code runs with nobody to relay to.
// Everything that arrives comes from a stranger's browser, so it is checked before use. Nobody can type anything to anybody.
import { load } from './net.js';
const ROOM = 'trentsim-campus1-', ROOMS = 4, SEATS = 24, EVERY = 95; // EVERY: milliseconds between position updates
export const WAIT = 20, COUNT = 5, LIMIT = 180, GRACE = 60, FIELD = 4; // seconds to join, to count down, the longest race, how long the rest get once somebody is there; computer runners fill up to FIELD
const COLOUR = ['Red', 'Amber', 'Golden', 'Copper', 'Maple', 'River', 'Misty', 'Mossy', 'Brave', 'Swift', 'Sleepy', 'Lucky', 'Quiet', 'Merry', 'Early', 'Tardy'], ANIMAL = ['Heron', 'Otter', 'Loon', 'Beaver', 'Osprey', 'Muskrat', 'Turtle', 'Mink', 'Pike', 'Swallow', 'Chipmunk', 'Raccoon', 'Moose', 'Owl', 'Fox', 'Goose', 'Porcupine', 'Bullfrog', 'Hare', 'Lynx', 'Crane', 'Badger', 'Newt', 'Cricket'];
export const nameOf = u => u < 0 ? ['Late Larry', 'Dashing Dana', 'Speedy Sasha'][-u - 1] : `${COLOUR[u % 16]} ${ANIMAL[(u >> 4) % 24]}`;

const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, person = v => whole(v, 1, 2e9), runner = v => person(v) || whole(v, -3, -1);
const spot = p => Array.isArray(p) && p.length === 6 && num(p[0], -2000, 2000) && num(p[1], -50, 400) && num(p[2], -2000, 2000) && num(p[3], -100, 100) && num(p[4], 0, 60) && whole(p[5], 0, 31);
const fair = g => g && typeof g === 'object' && person(g.g) && whole(g.seed, 0, 1e9) && person(g.by) && num(g.left, -400, WAIT + 1) && whole(g.b, -1, FIELD) && Array.isArray(g.in) && g.in.length <= SEATS && g.in.every(person) && Array.isArray(g.done) && g.done.length <= SEATS + FIELD && g.done.every(d => Array.isArray(d) && runner(d[0]) && num(d[1], 0, 400));

// on: game(game or null), hit({ from, to, x, z }), people(Map of id -> [x, y, z, turn, speed, flags]), tick(), near(id, place) -> has this runner arrived?
export function createCampus(on) {
  const me = 1 + Math.floor(Math.random() * 2e9 % 1999999999), people = new Map(); let run = 0, peer = null, up = null, host = false, room = 0, conns = new Map(), game = null, later = null, alone = false, mine = null, sent = 0, spoke = 0, ticks = 0, wanted = false;
  const now = () => performance.now(), send = (c, m) => { if (c?.open) try { c.send(m); } catch { /* closing */ } }, all = m => { for (const c of conns.keys()) send(c, m); }, rules = () => host || alone || !up; // do I keep the game?
  const pack = () => game && { g: game.g, seed: game.seed, by: game.by, left: (game.t0 - now()) / 1000, b: game.b, in: game.in, done: game.done }, unpack = (g, old) => ({ g: g.g, seed: g.seed, by: g.by, b: g.b, in: [...g.in], done: g.done.map(d => [d[0], d[1]]), t0: old?.g === g.g ? old.t0 : now() + g.left * 1000 });
  const push = () => { if (host && !alone) all({ t: 'game', game: pack() }); on.game(game); };
  const over = () => { game = null; if (alone) { alone = false; game = later && later.t0 > now() - LIMIT * 1000 ? later : null; later = null; on.game(null); if (game) on.game(game); } else push(); };

  function act(u, m) { // the rules, kept in one place: whoever relays decides
    const t = game ? (now() - game.t0) / 1000 : 0;
    if (m.t === 'open') { if (game) return; game = { g: 1 + Math.floor(Math.random() * 1e9), seed: Math.floor(Math.random() * 1e9), by: u, b: -1, in: [u], done: [], t0: now() + WAIT * 1000 }; push(); return; }
    if (!game || m.g !== game.g) return;
    if (m.t === 'join') { if (t < 0 && !game.in.includes(u) && game.in.length < SEATS) { game.in.push(u); push(); } }
    else if (m.t === 'out') { if (game.in.includes(u) && !game.done.some(d => d[0] === u)) { game.in = game.in.filter(v => v !== u); push(); } }
    else if (m.t === 'done') { const s = t - COUNT; if (s > 3 && num(m.s, 3, 400) && !game.done.some(d => d[0] === u) && (u < 0 || (game.in.includes(u) && on.near(u, people.get(u))))) { game.done.push([u, Math.abs(m.s - s) < 2.5 ? m.s : s]); push(); } }
    else if (m.t === 'hit') { if (t > COUNT || t < 0) if (u !== m.to && game.in.includes(u) && (m.to < 0 || game.in.includes(m.to))) { const h = { t: 'hit', from: u, to: m.to, x: m.x, z: m.z }; if (!alone) all(h); on.hit(h); } }
  }
  const okay = m => m && typeof m === 'object' && (m.t === 'open' || (person(m.g) && (m.t === 'join' || m.t === 'out' || (m.t === 'done' && num(m.s, 0, 400)) || (m.t === 'hit' && runner(m.to) && num(m.x, -1, 1) && num(m.z, -1, 1)))));
  function flush() { if (!host || now() - sent < EVERY) return; sent = now(); if (!conns.size) return; const list = []; if (mine) list.push([me, ...mine]); for (const c of conns.values()) if (c.u && c.p) list.push([c.u, ...c.p]); all({ t: 'all', list }); }

  const close = () => { run++; const p = peer; peer = up = null; host = false; conns = new Map(); people.clear(); on.people(people); try { p?.destroy(); } catch { /* already closed */ } };
  addEventListener('pagehide', close);
  const open = (id, go) => new Promise(ok => { const p = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 }); let done = false; const end = r => { if (done) return; done = true; clearTimeout(t); if (r !== 'ok' || go !== run) { p.destroy(); ok([go !== run ? 'stop' : r]); } else ok(['ok', p]); }, t = setTimeout(() => end('offline'), 9000); p.on('open', () => end('ok')); p.on('error', e => end(e.type === 'unavailable-id' ? 'taken' : 'offline')); });

  function serve(p, k) {
    peer = p; host = true; room = k; conns = new Map();
    p.on('connection', c => c.on('open', () => {
      if (c.label === 'probe') { send(c, { t: 'free', n: SEATS - 1 - conns.size }); setTimeout(() => c.close(), 800); return; }
      if (conns.size >= SEATS - 1) { send(c, { t: 'full' }); setTimeout(() => c.close(), 500); return; }
      const o = { u: 0, p: null, at: now() }; conns.set(c, o);
      const gone = () => { if (!conns.delete(c)) return; if (o.u) { people.delete(o.u); on.people(people); if (game && !alone) act(o.u, { t: 'out', g: game.g }); } }; o.gone = gone; c.on('close', gone); c.on('error', gone);
      c.on('data', m => { if (!m || typeof m !== 'object' || !conns.has(c)) return; o.at = now();
        if (m.t === 'hi') { if (o.u || !person(m.u) || m.u === me || [...conns.values()].some(q => q.u === m.u)) return; o.u = m.u; if (!game && fair(m.game)) { game = unpack(m.game); push(); } else send(c, { t: 'game', game: alone ? null : pack() }); return; }
        if (!o.u) return; if (m.t === 'p') { if (spot(m.p)) { o.p = m.p; people.set(o.u, m.p); on.people(people); flush(); } } else if (!alone && okay(m)) act(o.u, m); });
    }));
    p.on('disconnected', () => { if (peer === p && !p.destroyed) p.reconnect(); });
  }
  const join = (p, id, go) => new Promise(ok => {
    const c = p.connect(id, { reliable: true }); let done = false; const end = r => { if (done) return; done = true; clearTimeout(t); p.off('error', bad); if (r !== 'ok') c.close(); ok(go !== run ? 'stop' : r); }, t = setTimeout(() => end('silent'), 8000), bad = e => end(e.type === 'peer-unavailable' ? 'none' : 'offline'); p.on('error', bad);
    c.on('open', () => send(c, { t: 'hi', u: me, game: pack() }));
    c.on('data', m => { if (go !== run || !m || typeof m !== 'object') return;
      if (m.t === 'full') end('full');
      else if (m.t === 'game' && (m.game === null || fair(m.game))) { if (!done) { peer = p; up = c; host = false; end('ok'); if (game && m.game?.g !== game.g && game.in.includes(me)) alone = true; } if (up !== c) return; const g = m.game && unpack(m.game, alone ? later : game); if (alone) later = g; else { game = g; on.game(game); } } // busy in a game of my own: finish that first
      else if (up !== c) return;
      else if (m.t === 'all' && Array.isArray(m.list) && m.list.length <= SEATS) { people.clear(); for (const q of m.list) if (Array.isArray(q) && person(q[0]) && q[0] !== me) { const p = q.slice(1); if (spot(p)) people.set(q[0], p); } on.people(people); }
      else if (m.t === 'hit' && !alone && person(m.from) && runner(m.to) && num(m.x, -1, 1) && num(m.z, -1, 1)) on.hit(m);
      else if (m.t === 'move') again(300); });
    c.on('close', () => { if (up === c && go === run) again(100); });
  });
  let retry = 0; const again = ms => { close(); clearTimeout(retry); retry = setTimeout(find, ms + Math.random() * 900); };
  async function find() {
    close(); const go = run; try { await load(); } catch { if (go === run) again(45000); return; } if (go !== run) return;
    const [r, p] = await open(null, go); if (r === 'stop') return; if (r !== 'ok') return again(45000); peer = p;
    for (let k = 1, tries = 0; k <= ROOMS;) {
      const j = await join(p, ROOM + k, go); if (j === 'stop' || j === 'ok') return; if (j === 'offline') break; if (j === 'full' || (j === 'silent' && ++tries > 1)) { k++; tries = 0; continue; } if (j === 'silent') continue;
      const [h, q] = await open(ROOM + k, go); if (h === 'stop') return; if (h === 'ok') { peer = null; p.destroy(); serve(q, k); return; } if (h === 'offline') break; if (++tries > 4) { k++; tries = 0; continue; } await new Promise(s => setTimeout(s, 700)); if (go !== run) return;
    }
    again(45000);
  }
  function probe() { // a second campus should fold into the first once there is space
    const p = peer, go = run, n = conns.size + 1; if (!p) return; const c = p.connect(ROOM + 1, { reliable: true, label: 'probe' }); let done = false; const end = yes => { if (done) return; done = true; p.off('error', bad); c.close(); if (yes && go === run && !game) { all({ t: 'move' }); setTimeout(() => { if (go === run) again(0); }, 400); } }, bad = e => { if (e.type === 'peer-unavailable') end(true); }; p.on('error', bad); c.on('data', m => { if (m?.t === 'free') end(m.n >= n); }); setTimeout(() => end(false), 8000);
  }

  setInterval(() => {
    ticks++; if (!wanted) return; on.tick();
    if (rules() && game) { const t = (now() - game.t0) / 1000, first = game.done[0]; // the clock of the game
      if (t >= 0 && game.b < 0) { game.b = Math.max(0, Math.min(3, FIELD - game.in.length)); push(); }
      if (t >= 0 && (!game.in.length || t > COUNT + LIMIT || (first && t > COUNT + first[1] + GRACE) || game.in.every(u => game.done.some(d => d[0] === u)))) over(); }
    else if (game && now() - game.t0 > (COUNT + LIMIT + 15) * 1000) { game = null; on.game(null); }
    if (host) { flush(); for (const [c, o] of conns) if (now() - o.at > 20000) { c.close(); o.gone(); } if (room > 1 && !game && ticks % 240 === 0) probe(); }
    if (up && now() - spoke > 1000 && mine) { spoke = now(); send(up, { t: 'p', p: mine }); }
  }, 250);

  return { me, people, close, get game() { return game; }, get online() { return people.size; }, get linked() { return host || !!up; }, get host() { return host; }, get alone() { return alone; },
    start() { if (wanted) return; wanted = true; find(); },
    act(m) { if (rules()) act(me, m); else send(up, m); }, bot(u, s) { if (rules() && game) act(u, { t: 'done', g: game.g, s }); },
    at(p) { mine = p; people.delete(me); const t = now(); if (host) flush(); else if (up && t - spoke > EVERY) { spoke = t; send(up, { t: 'p', p }); } } };
}
