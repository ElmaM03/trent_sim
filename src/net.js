// net.js: racing other people without a server of our own. Browsers talk to each other directly (WebRTC). The free PeerJS
// service only introduces them. The first person in a room hosts it: they hand out lanes, start the race and pass messages on.
// Everything that arrives comes from a stranger's browser, so it is checked before use. Names are picked from a fixed list.
const LIB = 'https://unpkg.com/peerjs@1.5.4/dist/peerjs.min.js', ROOM = 'trentsim-row1-', ROOMS = 6, SEATS = 4, WAIT = 8;
export const CREW = ['Heron', 'Otter', 'Loon', 'Beaver', 'Osprey', 'Muskrat', 'Kingfisher', 'Turtle', 'Mink', 'Pike', 'Swallow', 'Heron II'];
let lib = null;
export const load = () => lib ||= new Promise((ok, no) => { if (window.Peer) return ok(); const s = document.createElement('script'); s.src = LIB; s.onload = ok; s.onerror = () => { lib = null; s.remove(); no(new Error('offline')); }; document.head.append(s); });
const num = (v, lo, hi) => typeof v === 'number' && v >= lo && v <= hi, seat = v => Number.isInteger(v) && v >= 0 && v < SEATS, name = v => Number.isInteger(v) && v >= 0 && v < CREW.length;
const state = m => num(m.x, -2000, 2000) && num(m.z, -2000, 2000) && num(m.h, -100, 100) && num(m.v, 0, 12) && num(m.n, 0, 9999);

// on: lobby({ seats, me, host, left }), go({ seed, seats, me }), state(seat, m), end(seat, time), left(seat), lost(reason)
export function createNet(on) {
  let run = 0, peer = null, host = false, up = null, conns = new Map(), seats = [], me = 0, racing = false, timer = 0, left = null;
  const close = () => { run++; clearInterval(timer); timer = 0; const p = peer; peer = up = null; conns = new Map(); host = racing = false; left = null; seats = []; try { p?.destroy(); } catch { /* already closed */ } };
  addEventListener('pagehide', close);
  const open = (id, mine) => new Promise(ok => { // a line to the introduction service, under a name of our own or a random one
    const p = id ? new window.Peer(id, { debug: 0 }) : new window.Peer({ debug: 0 }); let done = false; const end = r => { if (done) return; done = true; clearTimeout(t); if (r !== 'ok' || mine !== run) { p.destroy(); ok([mine !== run ? 'stop' : r]); } else ok(['ok', p]); }, t = setTimeout(() => end('offline'), 9000);
    p.on('open', () => end('ok')); p.on('error', e => end(e.type === 'unavailable-id' ? 'taken' : 'offline')); });
  const send = (c, m) => { if (c?.open) c.send(m); }, all = (m, but) => { for (const [i, c] of conns) if (i !== but) send(c, m); };
  const tell = () => { for (const [i, c] of conns) send(c, { t: 'room', seats, you: i, left }); on.lobby({ seats, me, host, left }); };

  function serve(p) {
    peer = p; host = true; me = 0; seats = [Math.floor(Math.random() * CREW.length), null, null, null]; conns = new Map(); left = null;
    p.on('connection', c => c.on('open', () => {
      const i = seats.indexOf(null); if (racing || i < 0) { send(c, { t: 'full' }); setTimeout(() => c.close(), 500); return; }
      let n; do n = Math.floor(Math.random() * CREW.length); while (seats.includes(n)); seats[i] = n; conns.set(i, c); left = WAIT; tell();
      const gone = () => { if (conns.get(i) !== c) return; conns.delete(i); if (racing) { all({ t: 'bye', i }); on.left(i); } else { seats[i] = null; if (!conns.size) left = null; tell(); } };
      c.on('close', gone); c.on('error', gone);
      c.on('data', m => { if (!m || typeof m !== 'object' || conns.get(i) !== c || !racing) return; if (m.t === 'p' && state(m)) { const q = { t: 'p', i, x: m.x, z: m.z, h: m.h, v: m.v, n: m.n }; all(q, i); on.state(i, q); } else if (m.t === 'end' && num(m.s, 40, 900)) { all({ t: 'end', i, s: m.s }, i); on.end(i, m.s); } });
    }));
    p.on('disconnected', () => { if (peer === p && !p.destroyed) p.reconnect(); });
    timer = setInterval(() => { if (racing || left === null) return; left--; if (left <= 0) api.start(); else tell(); }, 1000); tell();
  }
  const join = (p, id, mine) => new Promise(ok => {
    const c = p.connect(id, { reliable: true }); let done = false; const end = r => { if (done) return; done = true; clearTimeout(t); p.off('error', bad); if (r !== 'ok') c.close(); ok(mine !== run ? 'stop' : r); }, t = setTimeout(() => end('full'), 7000), bad = e => end(e.type === 'peer-unavailable' ? 'none' : 'offline'); p.on('error', bad);
    c.on('data', m => { if (mine !== run || !m || typeof m !== 'object') return;
      if (m.t === 'full') end('full');
      else if (m.t === 'room' && Array.isArray(m.seats) && m.seats.length === SEATS && m.seats.every(v => v === null || name(v)) && seat(m.you)) { peer = p; up = c; host = false; seats = m.seats; me = m.you; left = num(m.left, 0, 99) ? m.left : null; end('ok'); if (!racing) on.lobby({ seats, me, host, left }); }
      else if (m.t === 'go' && up === c && !racing && num(m.seed, 0, 1e9)) { racing = true; on.go({ seed: m.seed, seats, me }); }
      else if (racing && seat(m.i) && m.i !== me) { if (m.t === 'p' && state(m)) on.state(m.i, m); else if (m.t === 'end' && num(m.s, 40, 900)) on.end(m.i, m.s); else if (m.t === 'bye') on.left(m.i); } });
    c.on('close', () => { if (up === c && mine === run) { const was = racing; close(); on.lost(was ? 'race' : 'lobby'); } });
  });
  const api = {
    get on() { return !!peer; }, get racing() { return racing; },
    // code: a private room shared by link. Without one, take the first public room with a free lane, or open one.
    async find(code) {
      close(); const mine = run; try { await load(); } catch { if (mine === run) on.lost('offline'); return; } if (mine !== run) return;
      let [r, p] = await open(null, mine); if (r === 'stop') return; if (r !== 'ok') { on.lost('offline'); return; } peer = p;
      for (let k = 0; k < (code ? 4 : ROOMS * 2); k++) {
        const id = ROOM + (code ? 'x' + code : 1 + (k >> 1)), j = await join(p, id, mine); if (j === 'stop') return; if (j === 'ok') return;
        if (j === 'offline') break; if (j === 'full') { if (code) { on.lost('full'); close(); return; } k |= 1; continue; }
        const [h, q] = await open(id, mine); if (h === 'stop') return; if (h === 'ok') { peer = null; p.destroy(); serve(q); return; } if (h === 'offline') break;
        await new Promise(s => setTimeout(s, 900)); if (mine !== run) return;
      }
      close(); on.lost('offline');
    },
    start() { if (!host || racing || !conns.size) return; racing = true; const seed = Math.floor(Math.random() * 1e9); all({ t: 'go', seed }); on.go({ seed, seats: [...seats], me }); },
    state(m) { m = { t: 'p', ...m }; if (host) all({ ...m, i: 0 }); else send(up, m); }, end(s) { if (host) all({ t: 'end', i: 0, s }); else send(up, { t: 'end', s }); }, close,
  };
  return api;
}
