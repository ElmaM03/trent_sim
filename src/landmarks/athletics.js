// Trent Athletics Centre: a 1970s gym and pool in buff ribbed concrete, wrapped in 2010 (Perkins+Will) by a glass lobby,
// a floating copper box over a glass gym, and a low glass rowing-tank wing at the river end.
// Outline: OpenStreetMap. Roof levels: LiDAR. Faces: Tom Arban's photos of both sides and the architects' sections.
import { Kit, RIB, BOARD, PLAIN, GLASS } from './kit.js';

const BUFF = '#beb09a', CAP = '#d8ccb4', COPPER = '#ad8478', EDGE = '#b8552f', WOOD = '#b0502c', BLACK = '#33353a', ROOF = '#b9b8b0', WHITE = '#e9e4d8', GLAZE = '#4c5f63', FRAME = '#2f3236', SLOT = '#3c4344';

// The whole building sits on one grid turned about 39 degrees: s runs north-east along the river, t runs toward it.
const P = (s, t) => [.7757 * s + .6311 * t, -.6311 * s + .7757 * t];
const box = (s0, t0, s1, t1) => [P(s0, t0), P(s1, t0), P(s1, t1), P(s0, t1)];

export function buildAthletics({ material }) {
  const K = new Kit(), F = -.5, glass = { glass: GLAZE, frame: FRAME, bay: 1.7 };
  const block = (r, top, col, kind, foot = F) => { K.prism(r, foot, top, col, ROOF, kind); K.ledge([...r, r[0]], -.35, .06, top, top + .3, CAP); };
  const line = (...p) => p.map(q => P(...q));
  const slots = (a, b, list, y0, y1) => { const L = Math.hypot(b[0] - a[0], b[1] - a[1]); for (const [u, w] of list) { const q = v => [a[0] + (b[0] - a[0]) * v / L, a[1] + (b[1] - a[1]) * v / L]; K.glazing(q(u), q(u + w), y0, y1, { glass: SLOT, frame: FRAME, bay: 1.2, push: .06, bars: [(y0 + y1) / 2] }); } };

  // the older building: tall gym, pool hall, changing rooms, low entrances on the north side
  block(box(-383.7, 77.7, -347.8, 105.5), 12.2, BUFF, RIB);
  block([[-383.7, 105.5], [-347.8, 105.5], [-343.5, 105.5], [-343.5, 128.5], [-351.8, 128.5], [-351.8, 142.3], [-387.4, 142.3], [-387.4, 140], [-394.3, 140], [-394.3, 128], [-383.7, 128]].map(p => P(...p)), 10.4, BUFF, BOARD);
  block([[-347.8, 87], [-338.5, 88.8], [-329.8, 88.7], [-329.6, 96.5], [-320.1, 96.4], [-317, 100.1], [-316.8, 109.5], [-319.6, 119.8], [-330.5, 119.8], [-330.6, 123.4], [-343.5, 123.4], [-347.8, 105.5]].map(p => P(...p)), 9.8, BUFF, BOARD);
  block(box(-347.8, 79.9, -340, 87.6), 6.6, BUFF, BOARD);
  block([[-365.7, 142.3], [-351.8, 142.3], [-351.6, 143.8], [-354, 146.4], [-365.7, 146.4]].map(p => P(...p)), 6.3, BUFF, BOARD);
  slots(P(-351.8, 142.3), P(-387.4, 142.3), [[1.5, 9.5]], 7.2, 9.1);                         // long window over the terrace
  slots(P(-351.8, 142.3), P(-387.4, 142.3), [[31.6, 3.9]], F, 9.7);                          // tall glass slot by the pool
  slots(P(-351.8, 128.5), P(-351.8, 142.3), [[2, 1.2], [6, 1.2], [10, 1.2]], 3.2, 9.4);
  slots(P(-316.8, 109.5), P(-319.6, 119.8), [[2, 1.2], [6.5, 1.2]], 3.2, 8.8);
  slots(P(-319.6, 119.8), P(-330.5, 119.8), [[2, 1.2], [6.5, 1.2]], 3.2, 8.8);
  { // the north entrance (Google Street View, looked at only): glass doors behind concrete piers, under two stepped fascias
    const y = 3.62; K.glazing(P(-337.6, 88.75), P(-330.6, 88.7), y, 6.2, { ...glass, bay: 1.15, bars: [5.7], push: .08 }); K.prism(box(-339.6, 84.6, -329.6, 88.75), 6.2, 7.2, CAP, ROOF, BOARD); K.prism(box(-338, 86.2, -331, 88.75), 7.2, 8.1, CAP, ROOF, BOARD);
    K.prism(box(-339.4, 84.8, -329.8, 88.7), F, y, CAP, CAP); for (const s of [-339, -336.6, -330.2]) K.prism(box(s - .3, 85, s + .3, 86.2), y, 6.2, CAP, CAP, BOARD); }

  // 2010 addition: the core under one roof, clad below piece by piece
  const T = 12.2, core = [[-408.1, 93], [-383.7, 93], [-383.7, 133.5], [-429.8, 133.5], [-429.8, 112], [-418.9, 112], [-418.9, 107.6], [-408.1, 107.6]].map(p => P(...p));
  K.cap(core, T, ROOF);
  // glass lobby: tall panes with strong black horizontals, a dark band at the first floor
  const rows = [6.95, 7.8, 8.7, 9.6, 10.5, 11.4];
  for (const [a, b] of [line([-408.1, 93], [-383.7, 93]), line([-408.1, 107.6], [-408.1, 93])]) {
    K.glazing(a, b, F, 5.6, { ...glass, bay: 1.9 }); K.wall(a, b, 5.6, 6.3, BLACK, PLAIN, .12); K.glazing(a, b, 6.3, T - .35, { ...glass, bay: 3.8, bars: rows, w: .12 }); K.wall(a, b, T - .4, T + .15, BLACK, PLAIN, .14);
  }
  K.prism(box(-399.5, 95.5, -384.5, 108.5), T - .1, 14.3, WOOD, ROOF, BOARD);                // the wood-clad office block breaking through the roof
  // recessed buff wall with two tall banners, under the copper roof edge
  const [w0, w1] = line([-418.9, 107.6], [-408.1, 107.6]); K.wall(w0, w1, F, T - .8, BUFF, BOARD);
  for (const [u, c] of [[2.2, '#b5342c'], [6, '#e6ebee']]) { const at = v => [w0[0] + (w1[0] - w0[0]) * v / 10.8, w0[1] + (w1[1] - w0[1]) * v / 10.8]; K.wall(at(u), at(u + 2.5), 5.2, 9.4, c, PLAIN, .1); }
  K.wall(...line([-418.9, 112], [-418.9, 107.6]), F, T - .8, BUFF, BOARD);
  K.glazing(...line([-429.8, 112], [-418.9, 112]), F, T - .8, { ...glass, bars: [5.6, ...rows] });
  K.ledge(line([-430.6, 112], [-418.9, 112], [-418.9, 107.6], [-408.1, 107.6]), -.6, 1.5, T - .75, T + .15, EDGE, { top: ROOF, under: '#c9a27c' });
  // copper: a solid box floating over glass on the river side, wrapping the south-west corner
  const cop = 5.3, sw = line([-429.8, 133.5], [-429.8, 112]), se = line([-394.3, 133.5], [-429.8, 133.5]), river = P(-411.8, 133.5);
  K.glazing(P(-407, 133.5), P(-429.8, 133.5), F, cop, { ...glass, push: -.9 }); K.prism(box(-429.8, 132.4, -407, 133.7), cop - .12, cop, BLACK);
  K.panel(river, P(-429.8, 133.5), [[0, cop], [18, cop], [18, T + .15], [0, T + .15]], COPPER, RIB, .5, .3);
  K.wall(P(-394.3, 133.5), P(-411.8, 133.5), T - 1.2, T + .15, COPPER, RIB, .3); K.glazing(P(-407, 133.5), river, cop, T - 1.2, { ...glass, bars: [8.6] });
  for (let s = -428.9; s < -407; s += 5.4) K.prism(box(s - .17, 133, s + .17, 133.34), F, cop, WHITE);
  K.wall(...sw, F, 6, BUFF, BOARD); K.wall(...sw, 6, T, COPPER, RIB); K.glazing(P(-429.8, 125.5), P(-429.8, 113), 6.4, T - .9, { ...glass, push: .08, bay: 2.4, bars: rows.slice(1) }); K.wall(...sw, T - .8, T + .15, EDGE, PLAIN, .16);
  // glass fitness loft pushed out toward the river
  const loft = line([-394.3, 128], [-394.3, 139.1], [-407, 139.1], [-407, 133.5]), LT = 11;
  loft.slice(0, 3).forEach((a, i) => { const b = loft[i + 1]; K.glazing(a, b, F, 5, glass); K.wall(a, b, 5, 5.95, BLACK, PLAIN, .12); K.glazing(a, b, 5.95, LT - .2, { ...glass, bay: 3.2, bars: [7, 8.2, 9.6], w: .11 }); K.wall(a, b, LT - .25, LT + .15, BLACK, PLAIN, .12); });
  K.cap([...loft, P(-407, 128)], LT, ROOF); K.wall(P(-394.3, 133.5), P(-407, 133.5), LT - .2, T, COPPER, RIB, .02);
  // black louvred machine room on the roof
  const pent = box(-406.5, 117.5, -391.5, 130.5); K.prism(pent, T - .1, 14.2, '#44474b', '#8d8f8d');
  for (let y = T + .3; y < 14.1; y += .4) pent.forEach((a, i) => K.wall(a, pent[(i + 1) % 4], y, y + .14, '#26282b', PLAIN, .05));
  // rowing tanks: low, glass on three sides, thick dark roof
  const low = line([-429.8, 111.3], [-437.6, 111.3], [-437.6, 134.6], [-429.8, 134.6]).reverse();
  low.slice(0, 3).forEach((a, i) => { const b = low[i + 1]; K.glazing(a, b, F, 5.2, { ...glass, bay: 2.2 }); K.wall(a, b, F, 3.2, '#aaa69b', BOARD, .1); // block base (Street View)
    K.wall(a, b, 5.1, 5.95, BLACK, PLAIN, .2); });
  K.cap(low, 5.95, ROOF); K.wall(P(-429.8, 134.6), P(-429.8, 133.5), F, 5.95, BLACK); 
  // the long black entrance canopy on concrete posts
  K.prism(box(-417, 84.6, -391, 93), 6.25, 6.95, BLACK, '#6b6d6c');
  const posts = [[-415.6, 85.8], [-400.5, 85.8], [-392.2, 85.8]]; for (const [s, t] of posts) K.prism(box(s - .3, t - .3, s + .3, t + .3), 1.5, 6.25, WHITE, WHITE, BOARD);
  // dark posts close the glass corners
  for (const [s, t, y] of [[-408.1, 93, T + .15], [-394.3, 139.1, 11.15], [-407, 139.1, 11.15], [-437.6, 111.3, 5.95], [-437.6, 134.6, 5.95], [-429.8, 112, T - .8]]) K.prism(box(s - .16, t - .16, s + .16, t + .16), F, y, BLACK);
  const m = K.mesh(material); m.userData.solids = [...posts.map(([s, t]) => ({ rings: [box(s - .3, t - .3, s + .3, t + .3)], base: 3, top: 6 })), ...[-339, -336.6, -330.2].map(s => ({ rings: [box(s - .3, 85, s + .3, 86.2)], base: 2.5, top: 6 }))];
  return m;
}
