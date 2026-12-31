// nav.js: finds a way on foot from one spot to another, by the same rules that hold for the player: walls, water, steps, decks.
// It is a generator, so the work can be spread over many frames: run it for a few milliseconds at a time.
const CELL = 1.25, STEP = .42;
export function* findWay(player, from, to, limit = 90000) {
  // can you walk the straight line from (ax, az), feet at y? Gives the height at the far end, or null
  const line = (ax, az, y, bx, bz) => { const n = Math.max(1, Math.ceil(Math.hypot(bx - ax, bz - az) / STEP)); for (let i = 1; i <= n; i++) { const x = ax + (bx - ax) * i / n, z = az + (bz - az) * i / n, h = player.surface(x, z, y); if (h > y + .62 || h < y - .8 || !player.clear(x, z, h)) return null; y = h; } return y; };
  const roomy = (x, z, y) => { for (const [a, b] of [[.5, 0], [-.5, 0], [0, .5], [0, -.5]]) if (!player.clear(x + a, z + b, y) || Math.abs(player.surface(x + a, z + b, y) - y) > .8) return false; return true; };
  const key = (i, j, y) => (i + 2000) * 4000 + (j + 2000) + Math.round(y / 1.6) * 16e6, H = (x, z) => Math.hypot(x - to[0], z - to[1]) * 1.15;
  const heap = [], put = n => { let i = heap.push(n) - 1; while (i) { const p = (i - 1) >> 1; if (heap[p].f <= n.f) break; heap[i] = heap[p]; i = p; } heap[i] = n; };
  const take = () => { const top = heap[0], n = heap.pop(); if (heap.length) { let i = 0; for (;;) { let c = 2 * i + 1; if (c >= heap.length) break; if (c + 1 < heap.length && heap[c + 1].f < heap[c].f) c++; if (heap[c].f >= n.f) break; heap[i] = heap[c]; i = c; } heap[i] = n; } return top; };
  const start = { i: 0, j: 0, x: from[0], z: from[1], y: player.surface(from[0], from[1], Infinity), g: 0, f: H(...from), up: null }, best = new Map([[key(0, 0, start.y), 0]]); put(start); let end = null, seen = 0;
  while (heap.length && seen < limit) {
    const c = take(); if (c.g > best.get(key(c.i, c.j, c.y)) + 1e-6) continue; if (++seen % 60 === 0) yield null;
    if (Math.hypot(c.x - to[0], c.z - to[1]) < CELL * 1.5 && line(c.x, c.z, c.y, ...to) !== null) { end = { x: to[0], z: to[1], y: player.surface(to[0], to[1], c.y), up: c }; break; }
    for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) { if (!a && !b) continue; const i = c.i + a, j = c.j + b, x = from[0] + i * CELL, z = from[1] + j * CELL, g = c.g + CELL * Math.hypot(a, b); if (g >= (best.get(key(i, j, c.y)) ?? 1e9)) continue;
      const y = line(c.x, c.z, c.y, x, z); if (y === null) continue; const tight = !roomy(x, z, y), G = g + (tight ? 2.5 : 0), k = key(i, j, y); if (G >= (best.get(k) ?? 1e9)) continue; best.set(k, G); put({ i, j, x, z, y, g: G, f: G + H(x, z), up: c }); }
  }
  if (!end) return []; const raw = []; for (let n = end; n; n = n.up) raw.unshift([n.x, n.z, n.y]);
  const out = [raw[0]]; for (let i = 0; i < raw.length - 1;) { let j = Math.min(raw.length - 1, i + 24); for (; j > i + 1; j--) { const y = line(raw[i][0], raw[i][1], raw[i][2], raw[j][0], raw[j][1]); if (y !== null && Math.abs(y - raw[j][2]) < .3 && [.25, .5, .75].every(t => { const x = raw[i][0] + (raw[j][0] - raw[i][0]) * t, z = raw[i][1] + (raw[j][1] - raw[i][1]) * t; return roomy(x, z, player.surface(x, z, raw[i][2] + (raw[j][2] - raw[i][2]) * t)); })) break; } out.push(raw[j]); i = j; yield null; } // cut the corners it can
  return out;
}
export const lengthOf = p => p.slice(1).reduce((s, q, i) => s + Math.hypot(q[0] - p[i][0], q[1] - p[i][1]), 0);
