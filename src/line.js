// line.js: one connection to a room on the game's own server (server/room.js). Players never connect to each other, so nobody
// can see anybody's network address. The server only passes messages on; what they mean is up to campus.js and net.js.
export const key = () => Array.from(crypto.getRandomValues(new Uint8Array(12)), v => v.toString(16).padStart(2, '0')).join('');
const whole = v => Number.isInteger(v) && v >= 1 && v <= 2e9;

// Resolves to 'full', 'taken' or 'offline', or to the open line. on: host(u), join(u), left(u), all(list), up(u, m), down(m), cast(u, m), lost()
export const dial = (room, u, k, on) => new Promise(ok => {
  let ws, done = false; try { ws = new WebSocket(`${location.protocol === 'https:' ? 'wss' : 'ws'}://${location.host}/ws/${room}`); } catch { ok('offline'); return; }
  const put = m => { if (ws.readyState === 1) ws.send(JSON.stringify(m)); }, end = r => { if (done) return; done = true; clearTimeout(late); if (typeof r === 'string') { ws.onclose = null; ws.close(); } ok(r); }, late = setTimeout(() => end('offline'), 9000);
  const line = { host: 0, all: new Set(), p: p => put({ t: 'p', p }), up: m => put({ t: 'up', m }), down: (m, to) => put({ t: 'down', m, to }), cast: m => put({ t: 'cast', m }), lock: v => put({ t: 'lock', v }), sleep: v => put({ t: 'sleep', v }), close() { ws.onclose = ws.onmessage = null; ws.close(); } };
  ws.onopen = () => put({ t: 'hello', u, k }); ws.onclose = () => { if (done) on.lost(); else end('offline'); };
  ws.onmessage = e => { let m; try { m = JSON.parse(e.data); } catch { return; } if (!m) return;
    if (!done) { if (m.t === 'full' || m.t === 'taken') end(m.t); else if (m.t === 'in' && whole(m.host) && Array.isArray(m.all)) { line.host = m.host; line.all = new Set(m.all.filter(whole)); end(line); } return; }
    if (m.t === 'all') { if (Array.isArray(m.list) && m.list.length <= 24) on.all(m.list.filter(q => Array.isArray(q) && whole(q[0]) && q[0] !== u)); }
    else if (m.t === 'down') on.down(m.m); else if (!whole(m.u)) return;
    else if (m.t === 'host') { line.host = m.u; on.host(m.u); } else if (m.t === 'join') { line.all.add(m.u); on.join?.(m.u); } else if (m.t === 'left') { line.all.delete(m.u); on.left(m.u); }
    else if (m.t === 'up') on.up?.(m.u, m.m); else if (m.t === 'cast') on.cast?.(m.u, m.m); };
});
