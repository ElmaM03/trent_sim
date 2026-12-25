// lamps.js: the campus lamp, a dark post that curls over to a white globe (ClassFind's photos, Street View), and the taller
// parking-lot light. Used by the landmarks that place their own and by buildLamps, which reads the posts found in the LiDAR.
import { Kit, PLAIN } from './kit.js';
import { LAMPS } from './marks-data.js';

const POST = '#2f3a36', GLOBE = '#f3efe2';

// at [x, y, z], leaning toward `d` (unit [x, z]), `h` metres to the top of the curl
export function lamp(K, [x, y, z], d, h = 4.2, base = true) {
  const r = .5, P = (s, u) => [x + d[0] * s, y + u, z + d[1] * s], c = h - r;
  if (base) { K.beam(P(0, -.4), P(0, .7), .26, .26, POST); K.beam(P(0, .7), P(0, c), .11, .11, POST); }
  let q = P(0, c); for (let i = 1; i <= 6; i++) { const a = i / 6 * Math.PI, n = P(r - r * Math.cos(a), c + r * Math.sin(a)); K.beam(q, n, .08, .08, POST); q = n; }
  globe(K, [q[0], q[1] - .24, q[2]], .23);
}
function globe(K, c, R) {
  const S = (i, j) => { const t = i / 6 * 6.2832, v = j / 4 * Math.PI; return [c[0] + R * Math.sin(v) * Math.cos(t), c[1] + R * Math.cos(v), c[2] + R * Math.sin(v) * Math.sin(t)]; };
  for (let i = 0; i < 6; i++) for (let j = 0; j < 4; j++) { const m = S(i + .5, j + .5).map((v, k) => v - c[k]); if (j === 0) K.tri(S(i, 0), S(i, 1), S(i + 1, 1), m, GLOBE); else if (j === 3) K.tri(S(i, 3), S(i + 1, 3), S(i, 4), m, GLOBE); else K.quad(S(i, j), S(i + 1, j), S(i + 1, j + 1), S(i, j + 1), m, GLOBE, PLAIN); }
}

// every lamp found outdoors, apart from those a building's own file draws
export function buildLamps({ building, heightAt, material }) {
  const K = new Kit(), solids = [], clears = [];
  for (const [x, z, h, kind, a] of LAMPS) {
    const y = heightAt(x, z), d = [Math.cos(a), Math.sin(a)], P = (s, u) => [x + d[0] * s, y + u, z + d[1] * s];
    if (kind === 0) lamp(K, [x, y, z], d, h); else { // a steel post with flat heads
      K.beam(P(0, -.4), P(0, .6), .42, .42, '#b9b4a8'); K.beam(P(0, .6), P(0, h), .15, .15, POST, PLAIN, .1, .1);
      for (const s of kind === 2 ? [1, -1] : [1]) { K.beam(P(0, h - .08), P(.55 * s, h - .02), .07, .07, POST); K.beam(P(.5 * s, h), P(1.15 * s, h + .05), .38, .14, POST); K.beam(P(.56 * s, h - .085), P(1.1 * s, h - .04), .3, .02, GLOBE); }
    }
    const r = kind ? .22 : .14; solids.push({ rings: [[[x - r, z - r], [x + r, z - r], [x + r, z + r], [x - r, z + r]]], base: y, top: y + h }); clears.push([x - 1, z - 1, x + 1, z + 1, 12]);
  }
  const m = K.mesh(material); m.userData.solids = solids; building.clears = clears; return m;
}
