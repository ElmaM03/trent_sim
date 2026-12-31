"""The relay from server/room.js for playing on this computer: same messages, same rules. Change both together.
Used by serve.py. Standard library only; it understands just enough WebSocket for a browser."""
import base64, hashlib, json, re, struct, threading, time

EVERY, LIMIT, RATE = 90, 4000, 80
PATH = re.compile(r'^/ws/((?:campus-[1-4])|(?:row-(?:[1-9]|1[0-2]|x[a-z0-9]{6})))$')
rooms, lock = {}, threading.RLock()
dumps = lambda m: json.dumps(m, separators=(',', ':'))
number = lambda v: isinstance(v, (int, float)) and not isinstance(v, bool)


class Room:
    def __init__(self, seats): self.seats, self.all, self.host, self.locked, self.sent, self.swept = seats, {}, 0, False, 0, 0

    def give(self, s, m):
        try: s.send(dumps(m))
        except OSError: pass

    def tell(self, m, but=0):
        for u, a in list(self.all.items()):
            if u != but: self.give(a['sock'], m)

    def of(self, sock):
        for u, a in self.all.items():
            if a['sock'] is sock: return u, a
        return 0, None

    def elect(self):
        h = self.all.get(self.host)
        if h and not h['asleep']: return
        nxt = next((u for u, a in self.all.items() if not a['asleep']), 0) or (self.host if h else next(iter(self.all), 0))
        if nxt == self.host: return
        self.host = nxt
        if nxt: self.tell({'t': 'host', 'u': nxt})

    def drop(self, u):
        a = self.all.pop(u, None)
        if not a: return
        a['sock'].close()
        if not self.all: self.host, self.locked = 0, False; return
        self.tell({'t': 'left', 'u': u}); self.elect()

    def closed(self, sock):
        u, _ = self.of(sock)
        if u: self.drop(u)

    def message(self, sock, text, now):
        if len(text) > LIMIT: self.closed(sock); sock.close(); return
        try: m = json.loads(text)
        except ValueError: return
        if not isinstance(m, dict): return
        u, a = self.of(sock); t = m.get('t')
        if not a:
            if t == 'hello': self.hello(sock, m, now)
            return
        if now - a['from'] >= 1000: a['from'], a['count'] = now, 0
        a['count'] += 1
        if a['count'] > RATE: self.drop(u); return
        a['at'] = now
        if t == 'p':
            p = m.get('p')
            if isinstance(p, list) and len(p) <= 8 and all(map(number, p)):
                a['p'] = p
                if len(self.all) > 1 and now - self.sent >= EVERY:
                    self.sent = now; self.tell({'t': 'all', 'list': [[v, *b['p']] for v, b in self.all.items() if b['p'] is not None]})
        elif t == 'up':
            h = self.all.get(self.host)
            if h and h is not a: self.give(h['sock'], {'t': 'up', 'u': u, 'm': m.get('m')})
        elif t == 'cast': self.tell({'t': 'cast', 'u': u, 'm': m.get('m')}, u)
        elif t == 'sleep': a['asleep'] = m.get('v') is True; self.elect()
        elif u == self.host:
            if t == 'lock': self.locked = m.get('v') is True
            elif t == 'down':
                if 'to' not in m: self.tell({'t': 'down', 'm': m.get('m')}, u)
                else:
                    b = self.all.get(m['to']) if number(m['to']) else None
                    if b and b is not a: self.give(b['sock'], {'t': 'down', 'm': m.get('m')})
        if now - self.swept > 5000:
            self.swept = now
            for v, b in list(self.all.items()):
                if now - b['at'] > (90000 if b['asleep'] else 20000): self.drop(v)

    def hello(self, sock, m, now):
        u, k = m.get('u'), m.get('k')
        if not isinstance(u, int) or isinstance(u, bool) or not 1 <= u <= 2e9 or not isinstance(k, str) or not 8 <= len(k) <= 64: sock.close(); return
        old = self.all.get(u)
        if old:
            if old['k'] != k: self.give(sock, {'t': 'taken'}); sock.close(); return
            self.drop(u)
        if self.locked or len(self.all) >= self.seats: self.give(sock, {'t': 'full'}); sock.close(); return
        self.all[u] = {'sock': sock, 'k': k, 'p': None, 'at': now, 'from': now, 'count': 0, 'asleep': False}
        self.host = self.host or u
        self.give(sock, {'t': 'in', 'host': self.host, 'all': list(self.all)}); self.tell({'t': 'join', 'u': u}, u); self.elect()


class Sock:
    def __init__(self, conn): self.conn, self.open = conn, True
    def frame(self, op, b): self.conn.sendall(bytes([128 | op]) + (bytes([len(b)]) if len(b) < 126 else struct.pack('>BH', 126, len(b)) if len(b) < 65536 else struct.pack('>BQ', 127, len(b))) + b)
    def send(self, s):
        if self.open: self.frame(1, s.encode())
    def close(self):
        if not self.open: return
        self.open = False
        try: self.frame(8, struct.pack('>H', 1000))
        except OSError: pass


def handle(h):
    """h: the request handler of serve.py, for a path under /ws/"""
    r = PATH.match(h.path)
    if not r: return h.send_error(404)
    with lock: room = rooms.setdefault(r[1], Room(24 if r[1].startswith('campus') else 4))
    if h.headers.get('Upgrade', '').lower() != 'websocket':
        b = dumps({'n': len(room.all), 'free': 0 if room.locked else room.seats - len(room.all)}).encode()
        h.send_response(200); h.send_header('Content-Type', 'application/json'); h.send_header('Content-Length', str(len(b))); h.end_headers(); h.wfile.write(b); return
    if (h.headers.get('Origin') or '').split('://')[-1] != h.headers.get('Host'): return h.send_error(403)
    key = base64.b64encode(hashlib.sha1((h.headers.get('Sec-WebSocket-Key', '') + '258EAFA5-E914-47DA-95CA-C5AB0DC85B11').encode()).digest()).decode()
    h.wfile.write(f'HTTP/1.1 101 Switching Protocols\r\nUpgrade: websocket\r\nConnection: Upgrade\r\nSec-WebSocket-Accept: {key}\r\n\r\n'.encode()); h.wfile.flush(); h.close_connection = True
    h.connection.settimeout(120); sock = Sock(h.connection)
    try:
        while sock.open:
            a = h.rfile.read(2)
            if len(a) < 2: break
            op, n = a[0] & 15, a[1] & 127
            if n == 126: n = struct.unpack('>H', h.rfile.read(2))[0]
            elif n == 127: n = struct.unpack('>Q', h.rfile.read(8))[0]
            if n > 65536 or not a[1] & 128 or not a[0] & 128: break
            mask = h.rfile.read(4); b = bytes(c ^ mask[i & 3] for i, c in enumerate(h.rfile.read(n)))
            with lock:
                if op == 8: break
                if op == 9: sock.frame(10, b)
                elif op == 1: room.message(sock, b.decode('utf-8', 'replace'), time.monotonic() * 1000)
    except OSError: pass
    with lock: room.closed(sock); sock.close()
