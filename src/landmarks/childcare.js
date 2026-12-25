// Trent Child Care Centre (Teeple Architects, 1993), 1600 West Bank Drive. A long rubble-stone wall shields the playrooms from
// the road; plain stucco boxes stand behind it, with a stone chimney, three skylight boxes and a timber entrance canopy.
// Block outlines and heights are measured in the 2025 LiDAR points, set out along the building's own axes (u along the
// front, v towards the road). Front, entrance and living-room window follow the architect's photos; the back is inferred.
import { Kit, picnic, RUBBLE, GLASS, PLAIN, PLANK } from './kit.js';

const STUCCO = '#d5cbb8', STONE = '#b3a68c', COPING = '#8f8a80', ROOF = '#8c8a84', WOOD = '#a8622f', DARKWOOD = '#7a4a2a', GLAZE = '#46585e', CONC = '#c4bcac', IRON = '#3b3d40';
const F = 1.4, W = (u, v) => [-345 + .9548 * u + .2972 * v, 236 - .2972 * u + .9548 * v];

export function buildChildCare({ building, material, heightAt }) {
  const K = new Kit(), solids = [], P = (u, y, v) => { const p = W(u, v); return [p[0], y, p[1]]; };
  const ring = r => r.map(p => W(...p)), rect = (u0, v0, u1, v1) => [[u0, v0], [u1, v0], [u1, v1], [u0, v1]];
  const box = (u0, v0, u1, v1, y0, y1, c, top = c, kind = PLAIN) => K.prism(ring(rect(u0, v0, u1, v1)), y0, y1, c, top, kind);
  const post = (u, v, y0, y1, c = WOOD, s = .16) => box(u - s / 2, v - s / 2, u + s / 2, v + s / 2, y0, y1, c);
  // a stucco or stone block: walls up to the coping, the roof sunk behind it
  const block = (r, roof, top, c, kind = PLAIN) => {
    const g = ring(r); K.cap(g, roof, ROOF);
    g.forEach((a, i) => { const b = g[(i + 1) % g.length]; kind === RUBBLE ? masonry(a, b, F, top) : K.wall(a, b, F, top, c, kind); K.wall(b, a, roof, top, c); });
    K.ledge([...g, g[0]], -.28, .06, top, top + .09, COPING); building.rings.push(g);
  };
  // windows by the side they face, in cedar frames
  const face = { S: (v, a, b) => [W(b, v), W(a, v)], N: (v, a, b) => [W(a, v), W(b, v)], E: (u, a, b) => [W(u, a), W(u, b)], W: (u, a, b) => [W(u, b), W(u, a)] };
  const win = (side, at, a, b, y0, y1, bay = 1.2, bars = []) => { const [p, q] = face[side](at, a, b); K.glazing(p, q, y0, y1, { glass: GLAZE, frame: WOOD, bay, bars, push: .07, w: .11 }); };
  building.rings = [];
  // squared rubble in uneven courses, one flat stone at a time over a dark joint
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, TONES = ['#b9ab8d', '#a89c84', '#c6b897', '#8f8a7e', '#9c927e', '#d0c19c', '#7f7c74', '#b0a084'];
  const masonry = (p, q, y0, y1) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), at = t => [p[0] + (q[0] - p[0]) * t / l, p[1] + (q[1] - p[1]) * t / l];
    K.wall(p, q, y0, y1, '#6f695d', PLAIN);
    for (let y = y1; y > y0 + .02;) { const h = Math.min(y - y0, .2 + rnd() * .2); for (let t = 0; t < l - .02;) { let w = .35 + rnd() * .95; if (l - t - w < .3) w = l - t; K.wall(at(t + .012), at(t + w - .012), y - h + .012, y - .012, TONES[rnd() * TONES.length | 0], PLAIN, .03); t += w; } y -= h; } };
  const stone = (r, y0, y1) => { const g = ring(r); K.cap(g, y1, COPING); K.cap(g, y0, STONE, PLAIN, -1); g.forEach((p, i) => masonry(p, g[(i + 1) % g.length], y0, y1)); };

  // blocks, west to east
  block([[-21.1, 4.2], [-16.2, 4.2], [-16.2, 5], [6.6, 5], [6.6, 8.6], [-16.6, 8.6], [-21.1, 6]], 5.35, 5.5, STONE, RUBBLE);
  block([[-16.2, -1.6], [-13.5, -1.6], [-13.5, -2.3], [-9.4, -2.3], [-9.4, -1.4], [-2, -1.4], [-2, 5], [-16.2, 5]], 5.85, 6.15, STUCCO);
  block(rect(-9.4, -13.2, -1.7, -1.4), 6.42, 6.75, STUCCO);
  block(rect(-2, -2.3, 6.9, 5), 6.88, 7.35, STUCCO);
  block(rect(6.6, -7.8, 15.6, 1.6), 6.45, 6.75, STUCCO);
  block([[6.6, 1.6], [15.6, 1.6], [15.6, -7.8], [14.1, -7.8], [14.1, -9.3], [16.5, -9.9], [20.5, -8.1], [19.9, -7.4], [22.4, -6.2], [17.8, 5], [10.8, 5], [10.8, 9.6], [6.6, 9.6]], 5.85, 6.1, STUCCO);
  block([[21.7, -4.5], [24.4, -3.5], [20.9, 1.6], [19.2, 1.6]], 5.3, 5.5, STUCCO);

  // road side: the roof edge oversails the stone from the strip window to the stucco box
  box(-11.6, 5.1, 6.6, 9.3, 5.2, 5.42, WOOD, ROOF); box(-11.6, 9.3, 6.6, 9.34, 5.36, 5.46, IRON);
  const a = W(-16.6, 8.6), b = W(-21.1, 6), L = Math.hypot(b[0] - a[0], b[1] - a[1]), on = t => [a[0] + (b[0] - a[0]) * t / L, a[1] + (b[1] - a[1]) * t / L];
  K.glazing(a, on(2), 3.55, 4.65, { glass: GLAZE, frame: WOOD, bay: 2, push: .07, w: .12 }); win('S', 8.6, -16.6, -15.7, 3.7, 4.65, 1);
  win('S', 8.6, -14.3, -13.3, 3.95, 4.6, 1); win('S', 8.6, -11.3, -8.1, 4.5, 5.15, 1.6); win('S', 8.6, -1.6, -1.05, 3.6, 4.6, 1); win('S', 8.6, 5.1, 6.55, 2.3, 5.15, 1.5, [3.3, 4.2]);
  for (const u of [-5.6, -3.6, 1.6, 3.4]) box(u - .1, 8.6, u + .1, 8.8, 4.72, 4.92, IRON);

  // three skylight boxes in the living-room parapet and the stone chimney
  for (const u of [2.8, 3.75, 4.7]) { box(u - .33, 4, u + .33, 5.6, 5.4, 7.68, STUCCO, IRON); win('S', 5.6, u - .27, u + .27, 5.75, 7.5, 1); }
  stone(rect(-2.15, .1, -.8, 2.8), 5.8, 10.2); box(-1.75, .7, -1.2, 2.2, 10.2, 10.42, IRON);

  // back: glazed living room on the garden, playrooms opening on their yards under timber trellises
  win('N', -2.3, -1.4, 4.2, 2.75, 5.1, 1.15, [4.3]); win('N', -2.3, -1.4, 4.2, 5.4, 6.7, 1.87, [6.05]);
  win('N', -13.2, -8.9, -5.6, 2.7, 5.2, 1.1, [4.4]); win('N', -13.2, -4.9, -2.2, 2.35, 5.2, .95, [4.4]); win('N', -13.2, -8.9, -2.2, 5.6, 6.3, 1.7); win('W', -9.4, -12.9, -10.6, 2.7, 5.2, 1.15, [4.4]); win('W', -9.4, -6.6, -4.2, 2.7, 5.2, 1.2, [4.4]); win('E', -1.7, -11.8, -9.6, 2.9, 5.1, 1.1);
  win('N', -7.8, 6.9, 9.4, 2.4, 5.2, .9, [4.4]); win('N', -7.8, 10, 13.6, 2.75, 5.2, 1.2, [4.4]); win('N', -7.8, 6.9, 13.6, 5.6, 6.3, 1.7);
  win('N', -2.3, -13.1, -10, 2.7, 4.9, 1.05, [4.2]); win('W', -16.2, -.6, 3, 3, 4.9, 1.2, [4.2]);
  for (const [p, q] of [[[17.2, -9.58], [19.6, -8.5]], [[20.4, -7.16], [21.8, -6.49]]]) K.glazing(W(...p), W(...q), 3, 5, { glass: GLAZE, frame: WOOD, bay: 1.2, bars: [4.3], push: .07, w: .11 });
  for (const [u0, u1, v] of [[-5.2, -1.7, -13.2], [6.6, 9.5, -7.8]]) {
    for (const u of [u0 + .1, u1 - .1]) { post(u, v - 1.6, 1.8, 5.05); K.beam(P(u, 5.15, v), P(u, 5.15, v - 1.8), .1, .22, WOOD); solids.push(rect(u - .1, v - 1.7, u + .1, v - 1.5)); }
    for (let k = 0; k < 7; k++) K.beam(P(u0, 5.3, v - .2 - k * .25), P(u1, 5.3, v - .2 - k * .25), .06, .1, DARKWOOD);
  }
  // long shed between the garden and the east yard, vines on its garden side
  box(4.5, -16.5, 6.4, -2.3, F, 5.1, WOOD, IRON, PLANK); building.rings.push(ring(rect(4.5, -16.5, 6.4, -2.3)));
  box(3.95, -14.4, 4.5, -3.4, 1.8, 4.5, '#6d8a3c', '#83a046');

  // entrance: glazed porch, stone screen wall with its opening, canopy on two big beams
  const porch = [[10.8, 5], [12, 5], [12, 7.75], [10.8, 8.4]], pr = ring(porch); K.prism(pr, F, 5.1, WOOD); building.rings.push(pr);
  win('E', 12, 5.05, 5.9, 2.5, 4.95, .85, [3.4, 4.6]); win('E', 12, 5.95, 7.65, 2.5, 4.6, .85, [2.75]);
  { const p = W(12, 7.75), q = W(10.8, 8.4); K.glazing(p, q, 2.4, 5, { glass: GLAZE, frame: WOOD, bay: 1.4, bars: [3.4, 4.3], push: .05 }); }
  const w0 = [12.05, 7.95], w1 = [16.9, 11.7], wl = Math.hypot(w1[0] - w0[0], w1[1] - w0[1]), d = [(w1[0] - w0[0]) / wl, (w1[1] - w0[1]) / wl];
  const strip = (t0, t1) => [[t0, -.22], [t1, -.22], [t1, .22], [t0, .22]].map(([t, s]) => [w0[0] + d[0] * t - d[1] * s, w0[1] + d[1] * t + d[0] * s]), screen = (t0, t1, y0, y1, c, k) => k === RUBBLE ? stone(strip(t0, t1), y0, y1) : K.prism(ring(strip(t0, t1)), y0, y1, c);
  screen(0, 2.7, F, 3.3, STONE, RUBBLE); screen(0, 2.75, 4.4, 4.72, CONC, PLAIN); screen(0, 2.7, 4.72, 5.15, STONE, RUBBLE); screen(2.7, wl, F, 5.15, STONE, RUBBLE); solids.push(strip(0, wl));
  K.prism(ring(rect(10.85, 5.1, 17.8, 9.3)), 5.5, 5.72, WOOD, '#57524a'); K.ledge(ring([[17.86, 5.05], [17.86, 9.36], [10.85, 9.36]]), -.05, .06, 5.68, 5.78, IRON);
  for (let u = 11.5; u < 17.7; u += 1.2) K.beam(P(u, 5.4, 5.15), P(u, 5.4, 9.15), .16, .2, DARKWOOD);
  for (const v of [6.1, 8.35]) K.beam(P(10.8, 5.14, v), P(16.5, 5.14, v), .24, .34, WOOD);
  post(17.2, 5.25, 2, 5.5, WOOD, .2);

  // rooftop skylights, vents and ducts seen from above
  for (const [u, v, w, l] of [[-7.1, -7.5, 1.8, 1.1], [8.8, -3.9, 1.3, 1.9]]) box(u - w / 2, v - l / 2, u + w / 2, v + l / 2, 6.4, 6.75, CONC, '#7fa0ac', PLAIN);
  for (const [u, v, y, h] of [[-6.3, -6, 6.4, .7], [-5.3, -5.2, 6.4, .8], [10.8, -4.6, 6.4, 1], [11.9, -4, 6.4, 1], [18.1, -1.3, 5.8, .3], [14.4, 3.8, 5.8, .8]]) box(u - .35, v - .35, u + .35, v + .35, y, y + h, '#a7a8a6');

  // play yards: shelter, playhouse, toys, the fence by the lawn
  const G = (u, v) => heightAt(...W(u, v)), toy = (u, v, w, l, h, c) => { const y = G(u, v); box(u - w / 2, v - l / 2, u + w / 2, v + l / 2, y - .1, y + h, c); solids.push(rect(u - w / 2, v - l / 2, u + w / 2, v + l / 2)); };
  box(-10.1, -19.1, -6.4, -15.9, 4.5, 4.7, WOOD, ROOF); for (const u of [-9.9, -6.6]) for (const v of [-18.9, -16.1]) { post(u, v, 1.8, 4.5); solids.push(rect(u - .1, v - .1, u + .1, v + .1)); }
  { const y = G(18.6, -16.8); box(17.3, -17.8, 19.5, -15.8, y + 1, y + 1.15, WOOD); for (const u of [17.4, 19.4]) for (const v of [-17.7, -15.9]) post(u, v, y - .2, y + 2.5, WOOD, .12);
    for (const s of [-1, 1]) for (const n of [1, -1]) K.quad(P(17.2, y + 3.3, -16.8), P(19.6, y + 3.3, -16.8), P(19.6, y + 2.4, -16.8 + s * 1.15), P(17.2, y + 2.4, -16.8 + s * 1.15), [0, n, 0], '#d9b36a');
    K.beam(P(19.5, y + 1.1, -16.8), P(21.8, y + .15, -16.8), .6, .06, '#e2a92e'); K.beam(P(17.3, y + 1.05, -16.8), P(16.2, y, -16.8), .7, .08, DARKWOOD); solids.push(rect(17.3, -17.8, 19.5, -15.8)); }
  toy(-12.8, -13, 1.1, 1, .7, '#4f8a4a'); toy(26, -12.2, 1.3, .8, .7, '#d9662e'); toy(-23, -4.5, 1, 1, .35, '#e0b93a'); toy(-22, -5.4, .7, 1.3, .5, '#d9662e'); toy(13.2, -11.8, .9, 1, .6, DARKWOOD);
  const fence = pts => pts.slice(1).forEach((q, i) => { const p = pts[i], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / 2.2)), D = [(q[0] - p[0]) / l, (q[1] - p[1]) / l]; let e;
    for (let k = 0; k <= n; k++) { const u = p[0] + (q[0] - p[0]) * k / n, v = p[1] + (q[1] - p[1]) * k / n, y = G(u, v); post(u, v, y - .2, y + 1.25, DARKWOOD, .1); if (e) for (const h of [.25, .6, .95, 1.2]) K.beam(P(e[0], e[2] + h, e[1]), P(u, y + h, v), .05, .12, WOOD); e = [u, v, y]; }
    solids.push([[p[0] - D[1] * .08, p[1] + D[0] * .08], [q[0] - D[1] * .08, q[1] + D[0] * .08], [q[0] + D[1] * .08, q[1] - D[0] * .08], [p[0] + D[1] * .08, p[1] - D[0] * .08]]); });
  fence([[23.6, -4], [28.2, -10], [31.2, -11.8]]);
  const flat = solids.map(ring); flat.push(picnic(K, -328.2, heightAt(-328.2, 249.4), 249.4, .3));
  { const [x, z] = [-316, 247.4], y = heightAt(x, z), r = [[x - .5, z - .35], [x + .5, z - .35], [x + .5, z + .35], [x - .5, z + .35]]; K.prism(r, y - .1, y + 1.1, '#3f6fa3'); flat.push(r); }

  building.base = 2; building.top = 6; const m = K.mesh(material);
  m.userData.solids = [...building.rings.map(r => ({ rings: [r], base: 1.5, top: 6, id: building.id })), ...flat.map(r => ({ rings: [r], base: 1.2, top: 5.1 }))]; return m;
}
