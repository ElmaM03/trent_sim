// decks.js: everything you walk on above the ground: bridges, Trent's raised plazas and walkways, and their stairs.
// Shapes come from OpenStreetMap, heights from the LiDAR surface.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { palette, paint, solidMaterial } from './look.js';
import { Grid, toPts, inside } from './geom.js';

export function buildDecks(data, heightAt, modelled = {}) { // `modelled`: bridges drawn by landmarks/ instead
  const grid = new Grid(8), parts = [], V = (...a) => new THREE.Vector3(...a), segs = [], tops = [];
  const add = (g, c) => parts.push(paint(g.index ? g.toNonIndexed() : g, c).deleteAttribute('uv'));
  const bar = (a, b, w, h, c) => { // a box whose top centre line runs from a to b
    const g = new THREE.BoxGeometry(w, h, b.distanceTo(a) + .05).translate(0, -h / 2, 0);
    add(g.applyMatrix4(new THREE.Matrix4().lookAt(b, a, V(0, 1, 0))).translate((a.x + b.x) / 2, (a.y + b.y) / 2, (a.z + b.z) / 2), c);
  };
  for (const d of data.decks) {
    const p = []; for (let i = 0; i < d.p.length; i += 3) p.push(V(d.p[i], d.p[i + 1], d.p[i + 2]));
    for (let i = 0; i + 1 < p.length; i++) {
      const s = { a: p[i], b: p[i + 1], w: d.w / 2, k: d.k, own: !!(d.own || modelled[d.name] || modelled[`${Math.round(d.p[0])},${Math.round(d.p[2])}`]) }, e = s.w + 1; segs.push(s);
      grid.add(s, Math.min(s.a.x, s.b.x) - e, Math.min(s.a.z, s.b.z) - e, Math.max(s.a.x, s.b.x) + e, Math.max(s.a.z, s.b.z) + e);
    }
  }
  for (const q of data.plazas) {
    const rings = q.rings.map(toPts), xs = rings[0].map(p => p[0]), zs = rings[0].map(p => p[1]), t = { rings, y: q.y, c: q.c, nr: q.nr, nb: q.nb, full: !q.own || !!q.s }; if (!q.own) tops.push(t);
    grid.add(t, Math.min(...xs), Math.min(...zs), Math.max(...xs), Math.max(...zs));
  }
  const walls = new Grid(8); for (const [ax, ay, az, bx, by, bz] of data.walls || []) walls.add({ a: V(ax, ay, az), b: V(bx, by, bz) }, Math.min(ax, bx) - 1, Math.min(az, bz) - 1, Math.max(ax, bx) + 1, Math.max(az, bz) + 1);
  // the highest walkable level at (x, z) that is not above `limit`, or -Infinity
  const deckAt = (x, z, limit = Infinity) => {
    let y = -Infinity;
    for (const o of grid.at(x, z)) {
      let h;
      if (o.rings) { if (!inside(o.rings, x, z)) continue; h = o.y; } else {
        const { a, b, w } = o, dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
        if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) > w) continue; h = a.y + (b.y - a.y) * t;
      }
      if (h <= limit && h > y) y = h;
    }
    return y;
  };
  // is (x, z), with your feet at y, inside a raised floor? Plazas and wide steps stand on solid sides; under a bridge or a slab you only need headroom
  const under = (x, z, y) => {
    for (const { a, b } of walls.at(x, z)) { // the low concrete walls beside the steps
      const dx = b.x - a.x, dz = b.z - a.z, t = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1)));
      if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) < .4 && a.y + (b.y - a.y) * t > y + .7) return true;
    }
    for (const o of grid.at(x, z)) {
      let h;
      if (o.rings) { if (!(o.y > y + .7) || (!o.full && o.y > y + 1.95) || !inside(o.rings, x, z)) continue; h = o.y; } else {
        const { a, b, w } = o, dx = b.x - a.x, dz = b.z - a.z, t = ((x - a.x) * dx + (z - a.z) * dz) / (dx * dx + dz * dz || 1); if (t < 0 || t > 1) continue; // its rounded end overlaps the stairs that meet it
        if (Math.hypot(x - a.x - dx * t, z - a.z - dz * t) > w) continue; h = a.y + (b.y - a.y) * t; if (h <= y + .7 || h > y + 2.2) continue;
      }
      if (deckAt(x, z, y + .7) < h - .7) return true;
    }
    return false;
  };
  // Faryon Bridge's parapets: how far a body's middle may stray from the centre line, and where the camera may not go
  const spans = data.decks.filter(d => d.name === 'Faryon Bridge').map(({ p, w }) => { const e = p.length - 3, L = Math.hypot(p[e] - p[0], p[e + 2] - p[2]); return { x: p[0], z: p[2], dx: (p[e] - p[0]) / L, dz: (p[e + 2] - p[2]) / L, L, half: w / 2 }; });
  const along = (q, x, z) => { const a = (x - q.x) * q.dx + (z - q.z) * q.dz, o = (z - q.z) * q.dx - (x - q.x) * q.dz; return a > 0 && a < q.L && Math.abs(o) < q.half + .35 ? o : null; };
  const hem = pos => { for (const q of spans) { const o = along(q, pos.x, pos.z), room = q.half - .56; if (o === null || Math.abs(o) <= room) continue; const y = deckAt(pos.x, pos.z, pos.y + .7); if (!(Math.abs(y - pos.y) < 1.6)) continue; const k = Math.sign(o) * room - o; pos.x -= q.dz * k; pos.z += q.dx * k; } };
  const railed = (x, y, z, you) => spans.some(q => { if (along(q, you.x, you.z) === null) return false; const o = (z - q.z) * q.dx - (x - q.x) * q.dz; if (Math.abs(o) < q.half - .34) return false; const f = deckAt(you.x, you.z, you.y + .7); return Math.abs(f - you.y) < 1.6 && y < f + 1.4; }); // while you are on the bridge, the camera stays inside its walls or above them
  const drop = (x, y, z) => Math.max(heightAt(x, z), deckAt(x, z, y + .7)) < y - .9; // is there a fall just past the edge?
  const rail = (a, b) => {
    bar(a.clone().setY(a.y + 1.1), b.clone().setY(b.y + 1.1), .1, .1, palette.trim); bar(a.clone().setY(a.y + .6), b.clone().setY(b.y + .6), .05, .05, palette.trim);
    add(new THREE.BoxGeometry(.09, 1.1, .09).translate(a.x, a.y + .55, a.z), palette.trim);
  };
  for (const { a, b, w, k, own } of segs) {
    if (own) continue;
    const s = V(-(b.z - a.z), 0, b.x - a.x).normalize(), mid = a.clone().lerp(b, .5);
    if (k === 'steps') { // real treads about 15 cm high
      const n = Math.max(1, Math.round(Math.abs(b.y - a.y) / .15));
      for (let i = 0; i < n; i++) { const p = a.clone().lerp(b, i / n), q = a.clone().lerp(b, (i + 1) / n), y = Math.max(p.y, q.y); bar(p.setY(y), q.setY(y), w * 2, .35, palette.steps); }
    } else bar(a, b, w * 2, .5, mid.x > 32 || tops.some(t => inside(t.rings, mid.x, mid.z)) ? palette.brick : palette.concrete); // the east bank walkways are brick, Faryon Bridge is concrete
    for (const e of [-1, 1]) if (drop(mid.x + s.x * e * (w + .5), mid.y, mid.z + s.z * e * (w + .5))) { const o = s.clone().multiplyScalar(e * (w - .1)); rail(a.clone().add(o), b.clone().add(o)); }
  }
  // wide flights: [top edge, foot edge, top height, foot height, treads]; each tread is a slab reaching down behind the next
  const quad = (a, b, c, d, col) => { const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([a, b, c, a, c, d].flat(), 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); g.computeVertexNormals(); add(g, col); };
  for (const [ax, az, bx, bz, cx, cz, ex, ez, y0, y1, n] of data.stairs || []) {
    const flip = (bx - ax) * (cz - az) - (bz - az) * (cx - ax) < 0, h = i => y0 + (y1 - y0) * i / (n + 1), at = (t, s, y) => { const u = [ax + (cx - ax) * t, az + (cz - az) * t], v = [bx + (ex - bx) * t, bz + (ez - bz) * t], p = s ? v : u; return [p[0], y, p[1]]; };
    const face = (a, b, c, d, col) => flip ? quad(a, d, c, b, col) : quad(a, b, c, d, col);
    for (let i = 0; i <= n; i++) {
      face(at(i / n, 0, h(i)), at(i / n, 0, h(i + 1)), at(i / n, 1, h(i + 1)), at(i / n, 1, h(i)), palette.base); if (i === n) break;
      face(at(i / n, 0, h(i + 1)), at((i + 1) / n, 0, h(i + 1)), at((i + 1) / n, 1, h(i + 1)), at(i / n, 1, h(i + 1)), palette.steps);
      for (const s of [0, 1]) { const f = Math.min(y0, y1) - 2.4, q = [at(i / n, s, h(i + 1)), at(i / n, s, f), at((i + 1) / n, s, f), at((i + 1) / n, s, h(i + 1))]; (s ? !flip : flip) ? quad(q[3], q[2], q[1], q[0], palette.base) : quad(...q, palette.base); }
    }
  }
  for (const [ax, ay, az, bx, by, bz] of data.walls || []) { const a = V(ax, ay, az), b = V(bx, by, bz); for (let h = 0; h < 6; h += 1.5) bar(a.clone().setY(ay - h), b.clone().setY(by - h), .35, 1.6, palette.concrete); }
  for (const { rings, y, c, nr, nb } of tops) {
    const shape = new THREE.Shape(rings[0].map(p => new THREE.Vector2(p[0], -p[1]))); shape.holes = rings.slice(1).map(r => new THREE.Path(r.map(p => new THREE.Vector2(p[0], -p[1]))));
    add(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2).translate(0, y - .02, 0), c ? palette.steps : palette.brick);
    for (const r of rings) for (let i = 0; i < r.length; i++) {
      const [ax, az] = r[i], [bx, bz] = r[(i + 1) % r.length], L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.round(L / 3)); if (L < .1) continue;
      const nx = (bz - az) / L, nz = -(bx - ax) / L; // outward (rings are oriented by the bake)
      for (let k = 0; k < n; k++) {
        const P = t => [ax + (bx - ax) * t / n, az + (bz - az) * t / n], [x0, z0] = P(k), [x1, z1] = P(k + 1), g = Math.min(heightAt(x0, z0), heightAt(x1, z1)) - .5;
        if (g < y) { const w = new THREE.BufferGeometry(); w.setAttribute('position', new THREE.Float32BufferAttribute([x0, g, z0, x1, g, z1, x1, y - .02, z1, x0, g, z0, x1, y - .02, z1, x0, y - .02, z0], 3));
          w.setAttribute('normal', new THREE.Float32BufferAttribute(Array(6).fill([nx, 0, nz]).flat(), 3)); w.setAttribute('uv', new THREE.Float32BufferAttribute(new Float32Array(12), 2)); add(w, palette.base); }
        if (nr || nb?.some(b => (x0 + x1) / 2 > b[0] && (x0 + x1) / 2 < b[2] && (z0 + z1) / 2 > b[1] && (z0 + z1) / 2 < b[3])) continue; // its walls are drawn by a landmark
        const at = f => [x0 + (x1 - x0) * f, z0 + (z1 - z0) * f], falls = (f, e) => [f + .02, (f + e) / 2, e - .02].every(g => { const [x, z] = at(g); return drop(x + nx * .7, y, z + nz * .7); });
        const put = (f, e) => { const p = at(f), q = at(e); rail(V(p[0] - nx * .15, y, p[1] - nz * .15), V(q[0] - nx * .15, y, q[1] - nz * .15)); };
        if (falls(0, 1)) put(0, 1); else for (let f = 0; f < 4; f++) if (falls(f / 4, (f + 1) / 4)) put(f / 4, (f + 1) / 4); // leave the gap where a bridge or stair arrives
      }
    }
  }
  const mat = solidMaterial({ CROWD: 1 }); mat.side = THREE.DoubleSide;
  return { mesh: new THREE.Mesh(mergeGeometries(parts), mat), deckAt, under, hem, railed };
}
