// ground.js: paints grass, meadow and fallen leaves into one texture. Paths and roads are NOT painted here: they come
// from paving.png, shapes measured by LiDAR. The mask texture: red = water, green = mown lawn, blue = no grass blades.
import * as THREE from 'three';
import { palette } from './look.js';
import { toPts, rng } from './geom.js';

export function paintGround(data, field, trees, pave, renderer, small) {
  const { x0, z0, W, D } = field;
  const make = (s, draw) => { const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(D * s); draw(c.getContext('2d', { willReadFrequently: s <= 1 }), s, c); return c; };
  const path = (g, s, pts) => pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - x0) * s, (z - z0) * s));
  const poly = (g, s, rings) => { g.beginPath(); for (const r of rings) { path(g, s, toPts(r)); g.closePath(); } g.fill('evenodd'); };
  const areas = (g, s, k, col) => { g.fillStyle = col; for (const a of data.areas) if (a.k === k) poly(g, s, a.rings); };
  // mown lawn: within ~25 m of campus roads and buildings; drawn tiny, so scaling it up gives a soft edge
  const lawn = make(1 / 9, (g, s) => {
    g.strokeStyle = g.fillStyle = '#fff'; g.lineCap = g.lineJoin = 'round'; g.lineWidth = 46 * s;
    for (const p of data.paths) if (p.k === 'road') { g.beginPath(); path(g, s, toPts(p.p)); g.stroke(); }
    g.beginPath(); path(g, s, [[335, 555], [350, 606], [350, 632], [336, 630]]); g.stroke(); // the Environment Centre's gravel drive, not on the map
    g.beginPath(); path(g, s, [[-125, 548], [-150, 582], [-170, 610], [-190, 640], [-196, 655]]); g.stroke(); // the Rowing Club's track and boat lawn
    for (const b of data.buildings) { g.beginPath(); path(g, s, toPts(b.rings[0])); g.closePath(); g.stroke(); g.fill(); }
    areas(g, s, 'pitch', '#fff'); areas(g, s, 'park', '#fff');
  });
  const tint = (g, c, col, src) => { const t = document.createElement('canvas'); t.width = src.width; t.height = src.height; const q = t.getContext('2d'); q.drawImage(src, 0, 0); q.globalCompositeOperation = 'source-in'; q.fillStyle = col; q.fillRect(0, 0, t.width, t.height); g.imageSmoothingQuality = 'high'; g.drawImage(t, 0, 0, c.width, c.height); };

  const canvas = make((small ? 2016 : 4032) / W, (g, s, c) => {
    g.fillStyle = palette.ground; g.fillRect(0, 0, c.width, c.height); tint(g, c, palette.lawn, lawn); areas(g, s, 'pitch', palette.pitch); areas(g, s, 'marsh', palette.marsh);
    const r = rng(1);
    for (let i = 0; i < W * D / 1500; i++) { // big soft patches: greener hollows, drier rises
      const x = r() * c.width, y = r() * c.height, rad = (6 + r() * 26) * s, q = g.createRadialGradient(x, y, 0, x, y, rad), k = r();
      q.addColorStop(0, k < .4 ? 'rgba(96,128,48,.20)' : k < .75 ? 'rgba(214,178,84,.18)' : 'rgba(120,84,40,.10)'); q.addColorStop(1, 'rgba(0,0,0,0)'); g.fillStyle = q; g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    // under every real tree: a soft bed of leaf litter, then loose leaves
    g.fillStyle = palette.wood;
    for (let i = 0; i < trees.length; i += 5) { if (trees[i + 2] < 45) continue; g.globalAlpha = .34; g.beginPath(); g.arc((trees[i] / 10 - x0) * s, (trees[i + 1] / 10 - z0) * s, trees[i + 3] / 100 * 1.15 * s, 0, 7); g.fill(); }
    for (let i = 0; i < trees.length; i += 5) { const h = trees[i + 2] / 10, ev = trees[i + 4] > 85; if (h < 4.5 || ev) continue;
      const R = trees[i + 3] / 100 * 1.7, n = Math.min(26, 5 + h);
      for (let k = 0; k < n; k++) { const a = r() * 6.283, q = Math.sqrt(r()) * R; g.globalAlpha = .22 + r() * .25; g.fillStyle = palette.litter[Math.floor(r() * 4)]; const z = Math.max(1, .55 * s * (.5 + r())); g.fillRect((trees[i] / 10 + Math.cos(a) * q - x0) * s, (trees[i + 1] / 10 + Math.sin(a) * q - z0) * s, z, z); } }
    g.globalAlpha = 1;
  });
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace; texture.anisotropy = Math.min(8, renderer.capabilities.getMaxAnisotropy());

  const mc = make(1, (g, s, c) => {
    g.fillStyle = '#000'; g.fillRect(0, 0, c.width, c.height); tint(g, c, '#0f0', lawn); areas(g, s, 'marsh', '#000'); areas(g, s, 'water', '#f00');
    g.globalCompositeOperation = 'lighter'; g.fillStyle = '#00f'; for (const b of data.buildings) poly(g, s, b.rings); for (const p of data.plazas) poly(g, s, p.rings); g.strokeStyle = '#00f'; for (const f of data.flats || []) { poly(g, s, [f.ring]); poly(g, s, [f.hole]); g.lineWidth = 2.4 * s; g.stroke(); }
    g.strokeStyle = '#00f'; for (const d of data.decks) { g.lineWidth = (d.w + .8) * s; g.beginPath(); for (let k = 0; k < d.p.length; k += 3) g.lineTo((d.p[k] - x0) * s, (d.p[k + 2] - z0) * s); g.stroke(); } // walkways lying on the ground
  });
  const md = mc.getContext('2d').getImageData(0, 0, mc.width, mc.height).data, water = new THREE.CanvasTexture(mc);
  const pc = make(1, (g, s, c) => g.drawImage(pave, 0, 0, c.width, c.height)), pd = pc.getContext('2d').getImageData(0, 0, pc.width, pc.height).data;
  const paving = new THREE.Texture(pave); paving.flipY = false; paving.premultiplyAlpha = false; paving.anisotropy = 4; paving.needsUpdate = true;
  // where a landmark draws its own level ground (the stadium), the terrain is cut away
  const hr = (data.flats || []).flatMap(f => toPts(f.hole)), hx = hr.map(p => p[0]), hz = hr.map(p => p[1]), hb = hr.length ? [Math.min(...hx) - 1, Math.min(...hz) - 1, Math.max(...hx) + 1, Math.max(...hz) + 1] : [0, 0, 1, 1];
  const hc = document.createElement('canvas'); hc.width = Math.ceil((hb[2] - hb[0]) * 4); hc.height = Math.ceil((hb[3] - hb[1]) * 4); const hg = hc.getContext('2d'), rect = new THREE.Vector4(hb[0], hb[1], hb[2] - hb[0], hb[3] - hb[1]);
  hg.fillStyle = '#000'; hg.fillRect(0, 0, hc.width, hc.height); hg.fillStyle = '#fff';
  for (const f of data.flats || []) { hg.beginPath(); for (const [x, z] of toPts(f.hole)) hg.lineTo((x - hb[0]) / rect.z * hc.width, (z - hb[1]) / rect.w * hc.height); hg.fill(); }
  const hole = { texture: new THREE.CanvasTexture(hc), rect }; hole.texture.flipY = false; hole.texture.generateMipmaps = false; hole.texture.minFilter = THREE.LinearFilter;
  const at = (d, k, x, z) => { const i = Math.floor(x - x0), j = Math.floor(z - z0); return i >= 0 && j >= 0 && i < mc.width && j < mc.height ? d[(j * mc.width + i) * 4 + k] : 0; };
  return { texture, water, paving, hole, isWater: (x, z) => at(md, 0, x, z) > 127, isRoad: (x, z) => at(pd, 1, x, z) > 132, isPaved: (x, z) => at(pd, 0, x, z) > 128, isBare: (x, z) => at(md, 2, x, z) > 60 };
}
