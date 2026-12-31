// worker.js: runs on Cloudflare. It serves the game's files, and /ws/<room> connects a player to the relay in room.js.
// Players only ever talk to this server, so they cannot see each other's network address. Nothing is stored or logged here.
import { Room } from './room.js';
const ROOMS = /^\/ws\/(?:(campus-[1-4])|(row-(?:[1-9]|1[0-2]|x[a-z0-9]{6})))$/;

export default {
  async fetch(req, env) {
    const url = new URL(req.url), r = ROOMS.exec(url.pathname); if (!r) return url.pathname.startsWith('/ws/') ? new Response('No such room', { status: 404 }) : env.ASSETS.fetch(req);
    const from = req.headers.get('Origin'); if (from) { let host = ''; try { host = new URL(from).host; } catch { /* not a site */ } if (host !== url.host) return new Response('Not from here', { status: 403 }); } // other websites may not use this relay
    return env.ROOMS.get(env.ROOMS.idFromName(r[1] || r[2])).fetch(req);
  },
};

export class RelayRoom {
  constructor() { this.room = null; }
  async fetch(req) {
    this.room ||= new Room(new URL(req.url).pathname.startsWith('/ws/campus') ? 24 : 4); const room = this.room;
    if (req.headers.get('Upgrade') !== 'websocket') return Response.json({ n: room.all.size, free: room.locked ? 0 : room.seats - room.all.size }, { headers: { 'Cache-Control': 'no-store' } });
    const [client, sock] = Object.values(new WebSocketPair()); sock.accept();
    const gone = () => room.closed(sock); sock.addEventListener('message', e => room.message(sock, e.data, Date.now())); sock.addEventListener('close', gone); sock.addEventListener('error', gone);
    setTimeout(() => { if (!room.of(sock)[0]) room.end(sock); }, 8000); // connected but never said hello
    return new Response(null, { status: 101, webSocket: client });
  }
}
