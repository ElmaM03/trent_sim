// net.js: racing other people. Browsers only talk to the game's own server (line.js), so nobody can see anybody's network address.
// The first person in a room hosts it: they hand out lanes and start the race. If they leave, the next person takes over.
// Everything that arrives comes from a stranger's browser, so it is checked before use. Names are picked from a fixed list.
import { dial, key } from './line.js';
const ROOMS = 12, SEATS = 4, WAIT = 8;
export const CREW = ['Heron', 'Otter', 'Loon', 'Beaver', 'Osprey', 'Muskrat', 'Kingfisher', 'Turtle', 'Mink', 'Pike', 'Swallow', 'Heron II'];
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, name = v => Number.isInteger(v) && v >= 0 && v < CREW.length, person = v => Number.isInteger(v) && v >= 1 && v <= 2e9;
const state = p => p.length === 5 && num(p[0], -2000, 2000) && num(p[1], -2000, 2000) && num(p[2], -100, 100) && num(p[3], 0, 12) && num(p[4], 0, 9999), round = (v, k) => Math.round(v * k) / k;
const lanes = m => Array.isArray(m.seats) && m.seats.length === SEATS && Array.isArray(m.who) && m.who.length === SEATS && m.seats.every((v, i) => v === null ? m.who[i] === null : name(v) && person(m.who[i]));

// on: lobby({ seats, me, host, left }), go({ seed, seats, me }), state(seat, m), end(seat, time), left(seat), lost(reason)
export function createNet(on) {
  let run = 0, line = null, host = false, u = 0, seats = [], who = [], racing = false, timer = 0, left = null; // seats: a name for each lane, who: the person in it
  const close = () => { run++; clearInterval(timer); timer = 0; const l = line; line = null; host = racing = false; left = null; seats = []; who = []; l?.close(); };
  addEventListener('pagehide', close); document.addEventListener('visibilitychange', () => line?.sleep(document.hidden));
  const me = () => who.indexOf(u), show = () => on.lobby({ seats: [...seats], me: me(), host, left }), tell = () => { line.down({ t: 'room', seats, who, left }); show(); };
  const sit = v => { const i = who.indexOf(null); if (i < 0) return; let n; do n = Math.floor(Math.random() * CREW.length); while (seats.includes(n)); seats[i] = n; who[i] = v; };
  function lead() { // I hand out the lanes from now on
    host = true; if (racing) return; if (!seats.length) { seats = Array(SEATS).fill(null); who = Array(SEATS).fill(null); }
    who.forEach((v, i) => { if (v !== null && v !== u && !line.all.has(v)) seats[i] = who[i] = null; }); for (const v of [u, ...line.all]) if (!who.includes(v)) sit(v);
    left = line.all.size > 1 ? left ?? WAIT : null; clearInterval(timer); timer = setInterval(() => { if (!host || racing || left === null) return; left--; if (left <= 0) api.start(); else tell(); }, 1000); tell();
  }
  const ears = go => { const live = f => (...a) => { if (go === run && line) f(...a); }; return {
    host: live(v => { if (v === u) { if (!host) lead(); } else host = false; }),
    join: live(v => { if (!host || racing) return; sit(v); left = WAIT; tell(); }),
    left: live(v => { const i = who.indexOf(v); if (i < 0) return; if (racing) { on.left(i); return; } seats[i] = who[i] = null; if (host) { if (line.all.size < 2) left = null; tell(); } }),
    all: live(list => { if (racing) for (const [v, ...p] of list) { const i = who.indexOf(v); if (i >= 0 && state(p)) on.state(i, { x: p[0], z: p[1], h: p[2], v: p[3], n: p[4] }); } }),
    down: live(m => { if (host || racing || !m || typeof m !== 'object' || !lanes(m) || !m.who.includes(u)) return; seats = m.seats; who = m.who;
      if (m.t === 'room') { left = num(m.left, 0, 99) ? m.left : null; show(); } else if (m.t === 'go' && num(m.seed, 0, 1e9)) { racing = true; on.go({ seed: m.seed, seats: [...seats], me: me() }); } }),
    cast: live((v, m) => { const i = who.indexOf(v); if (racing && i >= 0 && m?.t === 'end' && num(m.s, 40, 900)) on.end(i, m.s); }),
    lost: () => { if (go !== run) return; const was = racing; close(); on.lost(was ? 'race' : 'offline'); } }; };
  const api = {
    get on() { return !!line; }, get racing() { return racing; },
    // code: a private room shared by link. Without one, take the first public room with a free lane, or open one.
    async find(code) {
      close(); const go = run; u = 1 + Math.floor(Math.random() * 1999999999); let r = 'full'; const secret = key();
      for (let k = 1; k <= (code ? 1 : ROOMS) && r === 'full'; k++) { r = await dial(`row-${code ? 'x' + code : k}`, u, secret, ears(go)); if (go !== run) { r.close?.(); return; } }
      if (typeof r === 'string') { close(); on.lost(r === 'full' ? 'full' : 'offline'); return; } line = r; if (document.hidden) line.sleep(true); if (line.host === u) lead(); // otherwise the host sends the lanes
    },
    start() { if (!host || racing || line.all.size < 2) return; racing = true; line.lock(true); const seed = Math.floor(Math.random() * 1e9); line.down({ t: 'go', seed, seats, who }); on.go({ seed, seats: [...seats], me: me() }); },
    state(m) { line?.p([round(m.x, 100), round(m.z, 100), round(m.h, 1000), round(m.v, 100), m.n]); }, end(s) { line?.cast({ t: 'end', s }); }, close,
  };
  return api;
}
