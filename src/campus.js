// campus.js: everybody who is walking around at the same time. Browsers only talk to the game's own server (line.js), which passes
// messages on, so nobody can see anybody's network address. One person's browser, the host, keeps the one running game of Late for Class.
// If they leave, the server picks the next and the game carries on, because everyone holds a copy of it.
// With no connection at all you are simply alone on campus: the same code runs with nobody to pass things to.
// Everything that arrives comes from a stranger's browser, so it is checked before use. Nobody can type anything to anybody.
import { dial, key } from './line.js';
const ROOMS = 4, SEATS = 24, EVERY = 110, NAP = 300; // EVERY: milliseconds between position updates; NAP: seconds in a hidden tab before you leave campus
export const WAIT = 20, COUNT = 5, LIMIT = 180, GRACE = 60, FIELD = 4; // seconds to join, to count down, the longest race, how long the rest get once somebody is there; computer runners fill up to FIELD
const COLOUR = ['Red', 'Amber', 'Golden', 'Copper', 'Maple', 'River', 'Misty', 'Mossy', 'Brave', 'Swift', 'Sleepy', 'Lucky', 'Quiet', 'Merry', 'Early', 'Tardy'], ANIMAL = ['Heron', 'Otter', 'Loon', 'Beaver', 'Osprey', 'Muskrat', 'Turtle', 'Mink', 'Pike', 'Swallow', 'Chipmunk', 'Raccoon', 'Moose', 'Owl', 'Fox', 'Goose', 'Porcupine', 'Bullfrog', 'Hare', 'Lynx', 'Crane', 'Badger', 'Newt', 'Cricket'];
export const nameOf = u => u < 0 ? ['Late Larry', 'Dashing Dana', 'Speedy Sasha'][-u - 1] : `${COLOUR[u % 16]} ${ANIMAL[(u >> 4) % 24]}`;

const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, whole = (v, lo, hi) => Number.isInteger(v) && v >= lo && v <= hi, person = v => whole(v, 1, 2e9), runner = v => person(v) || whole(v, -3, -1);
const spot = p => Array.isArray(p) && p.length === 6 && num(p[0], -2000, 2000) && num(p[1], -50, 400) && num(p[2], -2000, 2000) && num(p[3], -100, 100) && num(p[4], 0, 60) && whole(p[5], 0, 31);
const fair = g => g && typeof g === 'object' && person(g.g) && whole(g.seed, 0, 1e9) && person(g.by) && num(g.left, -400, WAIT + 1) && whole(g.b, -1, FIELD) && Array.isArray(g.in) && g.in.length <= SEATS && g.in.every(person) && Array.isArray(g.done) && g.done.length <= SEATS + FIELD && g.done.every(d => Array.isArray(d) && runner(d[0]) && num(d[1], 0, 400));

// on: game(game or null), hit({ from, to, x, z }), people(Map of id -> [x, y, z, turn, speed, flags]), tick(), near(id, place) -> has this runner arrived?
export function createCampus(on) {
  const me = 1 + Math.floor(Math.random() * 1999999999), secret = key(), people = new Map(), away = new Map(); let run = 0, line = null, host = false, room = 0, game = null, later = null, alone = false, fresh = false, mine = null, was = '', spoke = 0, ticks = 0, wanted = false, hidden = 0;
  const now = () => performance.now(), rules = () => host || alone || !line; // do I keep the game?
  const pack = () => game && { g: game.g, seed: game.seed, by: game.by, left: (game.t0 - now()) / 1000, b: game.b, in: game.in, done: game.done }, unpack = (g, old) => ({ g: g.g, seed: g.seed, by: g.by, b: g.b, in: [...g.in], done: g.done.map(d => [d[0], d[1]]), t0: Math.min(old?.g === g.g ? old.t0 : Infinity, now() + g.left * 1000) });
  // t0: a slow message can only make the start look later than it is, so the earliest one heard is the right one
  const push = () => { if (host) line.down({ t: 'game', game: pack() }); on.game(game); };
  const over = () => { game = null; if (alone) { alone = false; game = later && later.t0 > now() - LIMIT * 1000 ? later : null; later = null; on.game(null); if (game) on.game(game); } else push(); };

  function act(u, m) { // the rules, kept in one place: whoever relays decides
    const t = game ? (now() - game.t0) / 1000 : 0;
    if (m.t === 'open') { if (game) return; game = { g: 1 + Math.floor(Math.random() * 1e9), seed: Math.floor(Math.random() * 1e9), by: u, b: -1, in: [u], done: [], t0: now() + WAIT * 1000 }; push(); return; }
    if (!game || m.g !== game.g) return;
    if (m.t === 'join') { if (t < 0 && !game.in.includes(u) && game.in.length < SEATS) { game.in.push(u); push(); } }
    else if (m.t === 'out') { if (game.in.includes(u) && !game.done.some(d => d[0] === u)) { game.in = game.in.filter(v => v !== u); push(); } }
    else if (m.t === 'done') { const s = t - COUNT; if (s > 3 && num(m.s, 3, 400) && !game.done.some(d => d[0] === u) && (u < 0 || (game.in.includes(u) && on.near(u, people.get(u))))) { game.done.push([u, Math.abs(m.s - s) < 2.5 ? m.s : s]); push(); } }
    else if (m.t === 'hit') { if (t > COUNT || t < 0) if (u !== m.to && game.in.includes(u) && (m.to < 0 || game.in.includes(m.to))) { const h = { t: 'hit', from: u, to: m.to, x: m.x, z: m.z }; if (host) line.down(h); on.hit(h); } }
  }
  const okay = m => m && typeof m === 'object' && (m.t === 'open' || (person(m.g) && (m.t === 'join' || m.t === 'out' || (m.t === 'done' && num(m.s, 0, 400)) || (m.t === 'hit' && runner(m.to) && num(m.x, -1, 1) && num(m.z, -1, 1)))));

  const close = () => { run++; const l = line; line = null; host = false; people.clear(); on.people(people); l?.close(); };
  addEventListener('pagehide', close);
  const hi = () => { fresh = true; line.up({ t: 'hi', game: pack() }); };
  function lead(u) { // the server says who is the host
    const old = host; host = u === me; if (!host) { hi(); return; } if (old) return;
    if (alone) { alone = false; if (later && later.t0 > now() - LIMIT * 1000) { game = later; on.game(null); } later = null; } push(); // the campus comes before a game of my own
  }
  const ears = go => { const mineStill = f => (...a) => { if (go === run && line) f(...a); }; return {
    host: mineStill(lead), left: mineStill(u => { people.delete(u); on.people(people); }),
    all: mineStill(list => { people.clear(); for (const [u, ...p] of list) if (spot(p)) people.set(u, p); on.people(people); }),
    up: mineStill((u, m) => { if (!host || !m || typeof m !== 'object') return; if (m.t === 'hi') { if (!game && fair(m.game)) { game = unpack(m.game); push(); } else line.down({ t: 'game', game: pack() }, u); } else if (okay(m)) act(u, m); }),
    down: mineStill(m => { if (host || !m || typeof m !== 'object') return;
      if (m.t === 'game' && (m.game === null || fair(m.game))) { if (fresh) { fresh = false; if (game && m.game?.g !== game.g && game.in.includes(me)) alone = true; } const g = m.game && unpack(m.game, alone ? later : game); if (alone) later = g; else { game = g; on.game(game); } } // busy in a game of my own: finish that first
      else if (m.t === 'hit' && !alone && person(m.from) && runner(m.to) && num(m.x, -1, 1) && num(m.z, -1, 1)) on.hit(m);
      else if (m.t === 'move') again(300); }),
    lost: () => { if (go === run) again(400); } }; };
  let retry = 0, misses = 0; const again = ms => { close(); clearTimeout(retry); retry = setTimeout(find, ms + Math.random() * 900); };
  async function find() {
    close(); const go = run;
    for (let k = 1; k <= ROOMS; k++) {
      const l = await dial(`campus-${k}`, me, secret, ears(go)); if (go !== run) { l.close?.(); return; } if (l === 'full') continue; if (typeof l === 'string') break;
      line = l; room = k; misses = 0; if (document.hidden) l.sleep(true); if (l.host === me) { host = true; alone = false; push(); } else { host = false; hi(); } return;
    }
    again(Math.min(45000, 1000 * 2 ** misses++)); // soon at first, in case the server is only restarting
  }
  async function probe() { // a second campus should fold into the first once there is space
    const go = run, n = line.all.size; try { const r = await (await fetch('/ws/campus-1')).json(); if (go === run && host && !game && r.free >= n) { line.down({ t: 'move' }); again(400); } } catch { /* next time */ }
  }
  document.addEventListener('visibilitychange', () => { hidden = document.hidden ? now() : 0; line?.sleep(document.hidden); if (!document.hidden && wanted && !line) again(0); }); // someone who is looking keeps the game

  function say(p, idle) { // where I am: often while I move and somebody is there to see it, now and then otherwise
    const t = now(), at = p.join(), alike = at === was || line.all.size < 2; if (t - spoke < (alike ? Math.max(idle, line.all.size < 2 ? 4000 : 1000) : EVERY)) return; spoke = t; was = at; line.p(p);
  }
  setInterval(() => {
    ticks++; if (!wanted) return; on.tick();
    if (rules() && game) { const t = (now() - game.t0) / 1000, first = game.done[0]; // the clock of the game
      if (t >= 0 && game.b < 0) { game.b = Math.max(0, Math.min(3, FIELD - game.in.length)); push(); }
      if (t >= 0 && (!game.in.length || t > COUNT + LIMIT || (first && t > COUNT + first[1] + GRACE) || game.in.every(u => game.done.some(d => d[0] === u)))) over(); }
    else if (game && now() - game.t0 > (COUNT + LIMIT + 15) * 1000) { game = null; on.game(null); }
    if (hidden && now() - hidden > NAP * 1000 && line && !game) { close(); clearTimeout(retry); }
    if (host && game) for (const u of [...game.in]) if (line.all.has(u)) away.delete(u); else if (!away.has(u)) away.set(u, now()); else if (now() - away.get(u) > 12000) { away.delete(u); act(u, { t: 'out', g: game.g }); if (!game) break; } // a short dropout does not cost you your place
    if (host && room > 1 && !game && ticks % 240 === 0) probe(); if (line && mine) say(mine, 1000);
  }, 250);

  return { me, people, close, get game() { return game; }, get online() { return people.size; }, get linked() { return !!line; }, get host() { return host; }, get alone() { return alone; },
    start() { if (wanted) return; wanted = true; find(); },
    act(m) { if (rules()) act(me, m); else line.up(m); }, bot(u, s) { if (rules() && game) act(u, { t: 'done', g: game.g, s }); },
    at(p) { mine = p; if (line) say(p, 1000); } };
}
