// room.js: one room of the relay. It passes small messages between the people in it and never tells anyone who else is connected
// beyond the random number each browser picked. It stores nothing. tools/relay.py is the same thing for playing on your own computer:
// change both together.
// In:  hello { u, k }, p { p: [numbers] }, up { m } (to the host), down { m, to } (host only), cast { m } (to everyone else), lock { v } (host only), sleep { v }
// Out: in { host, all }, full, taken, join { u }, left { u }, host { u }, all { list: [[u, ...numbers]] }, up { u, m }, down { m }, cast { u, m }
const EVERY = 90, LIMIT = 4000, RATE = 80; // EVERY: ms between position updates; LIMIT: longest message; RATE: most messages a second from one person
export class Room {
  constructor(seats) { this.seats = seats; this.all = new Map(); this.host = 0; this.locked = false; this.sent = 0; this.swept = 0; }
  give(s, m) { try { s.send(typeof m === 'string' ? m : JSON.stringify(m)); } catch { /* closing */ } }
  tell(m, but = 0) { const s = JSON.stringify(m); for (const [u, a] of this.all) if (u !== but) this.give(a.sock, s); }
  end(s) { try { s.close(1000, ''); } catch { /* closed */ } }
  of(sock) { for (const [u, a] of this.all) if (a.sock === sock) return [u, a]; return [0, null]; }
  elect() { // the host is whoever has been here longest and has the game on screen
    const h = this.all.get(this.host); if (h && !h.asleep) return; let next = 0; for (const [u, a] of this.all) if (!a.asleep) { next = u; break; }
    if (!next) next = h ? this.host : this.all.keys().next().value || 0; if (next === this.host) return; this.host = next; if (next) this.tell({ t: 'host', u: next });
  }
  drop(u) { const a = this.all.get(u); if (!a) return; this.all.delete(u); this.end(a.sock); if (!this.all.size) { this.host = 0; this.locked = false; return; } this.tell({ t: 'left', u }); this.elect(); }
  closed(sock) { const [u] = this.of(sock); if (u) this.drop(u); }
  message(sock, text, now) {
    if (typeof text !== 'string' || text.length > LIMIT) { this.closed(sock); this.end(sock); return; }
    let m; try { m = JSON.parse(text); } catch { return; } if (!m || typeof m !== 'object') return;
    const [u, a] = this.of(sock); if (!a) { if (m.t === 'hello') this.hello(sock, m, now); return; }
    if (now - a.from >= 1000) { a.from = now; a.count = 0; } if (++a.count > RATE) { this.drop(u); return; } a.at = now;
    if (m.t === 'p') { if (Array.isArray(m.p) && m.p.length <= 8 && m.p.every(v => typeof v === 'number')) { a.p = m.p; if (this.all.size > 1 && now - this.sent >= EVERY) { this.sent = now; const list = []; for (const [v, b] of this.all) if (b.p) list.push([v, ...b.p]); this.tell({ t: 'all', list }); } } }
    else if (m.t === 'up') { const h = this.all.get(this.host); if (h && h !== a) this.give(h.sock, { t: 'up', u, m: m.m }); }
    else if (m.t === 'cast') this.tell({ t: 'cast', u, m: m.m }, u);
    else if (m.t === 'sleep') { a.asleep = m.v === true; this.elect(); }
    else if (u === this.host) { if (m.t === 'lock') this.locked = m.v === true; else if (m.t === 'down') { if (m.to === undefined) this.tell({ t: 'down', m: m.m }, u); else { const b = this.all.get(m.to); if (b && b !== a) this.give(b.sock, { t: 'down', m: m.m }); } } }
    if (now - this.swept > 5000) { this.swept = now; for (const [v, b] of [...this.all]) if (now - b.at > (b.asleep ? 90000 : 20000)) this.drop(v); } // lost connections do not always say goodbye
  }
  hello(sock, m, now) {
    const { u, k } = m; if (!Number.isInteger(u) || u < 1 || u > 2e9 || typeof k !== 'string' || k.length < 8 || k.length > 64) { this.end(sock); return; }
    const old = this.all.get(u); if (old) { if (old.k !== k) { this.give(sock, { t: 'taken' }); this.end(sock); return; } this.drop(u); } // the same browser coming back
    if (this.locked || this.all.size >= this.seats) { this.give(sock, { t: 'full' }); this.end(sock); return; }
    this.all.set(u, { sock, k, p: null, at: now, from: now, count: 0, asleep: false }); if (!this.host) this.host = u;
    this.give(sock, { t: 'in', host: this.host, all: [...this.all.keys()] }); this.tell({ t: 'join', u }, u); this.elect();
  }
}
