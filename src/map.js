// map.js: the campus painted once as a paper trail map, then shown as a turning minimap and a full map you can drag and zoom.
import { toPts } from './geom.js';

const INK = '#33291d', PAPER = '#f3e8cf', C = { land: '#dfdcae', lawn: '#cfd69a', wood: '#b9c283', leaf: ['#d99a4e', '#cf7f45', '#dcb457'], fir: '#8ea56f', water: '#8fbcc6', shore: '#6c9dab', path: '#fbf4e2', road: '#e9dcc0', edge: '#bfae8b', house: '#cdb896', named: '#b5583a', pitch: '#a9c07a' };

function paint(data, field, trees, pave, places, small) {
  const { x0, z0, W, D } = field, s = small ? 1 : 1.6, make = o => { const c = document.createElement('canvas'); c.width = Math.round(W * s); c.height = Math.round(D * s); return [c, c.getContext('2d', o)]; };
  const [c, g] = make(), trace = pts => pts.forEach(([x, z], i) => g[i ? 'lineTo' : 'moveTo']((x - x0) * s, (z - z0) * s));
  const poly = rings => { g.beginPath(); for (const r of rings) { trace(r); g.closePath(); } };
  g.fillStyle = C.land; g.fillRect(0, 0, c.width, c.height); g.lineJoin = g.lineCap = 'round';
  for (const [k, col] of [['wood', C.wood], ['park', C.lawn], ['grass', C.lawn], ['pitch', C.pitch]]) for (const a of data.areas) if (a.k === k) { poly(a.rings.map(toPts)); g.fillStyle = col; g.fill('evenodd'); }
  // paving.png holds distances to the edge of paths (red) and roads (green): turn them into soft-edged shapes
  const [m, q] = make({ willReadFrequently: true }); q.drawImage(pave, 0, 0, m.width, m.height); const im = q.getImageData(0, 0, m.width, m.height), d = im.data;
  const rgb = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), E = rgb(C.edge), P = rgb(C.path), R = rgb(C.road);
  for (let i = 0; i < d.length; i += 4) { const v = d[i], t = Math.min(1, Math.max(0, (v - 126) / 10)), col = d[i + 1] > 128 ? R : P; for (let k = 0; k < 3; k++) d[i + k] = E[k] + (col[k] - E[k]) * t; d[i + 3] = Math.min(255, Math.max(0, (v - 108) * 14)); }
  q.putImageData(im, 0, 0); g.drawImage(m, 0, 0); m.width = 0;
  for (const a of data.areas) if (a.k === 'water') { poly(a.rings.map(toPts)); g.fillStyle = C.water; g.fill('evenodd'); g.strokeStyle = C.shore; g.lineWidth = 1.2 * s; g.stroke(); }
  for (let i = 0; i < trees.length; i += 5) { const h = trees[i + 2] / 10; if (h < 4) continue; g.globalAlpha = .75; g.fillStyle = trees[i + 4] > 85 ? C.fir : C.leaf[i / 5 % 3]; g.beginPath(); g.arc((trees[i] / 10 - x0) * s, (trees[i + 1] / 10 - z0) * s, Math.max(1, trees[i + 3] / 100 * .62) * s, 0, 7); g.fill(); }
  g.globalAlpha = 1;
  for (const k of data.decks) { const pts = []; for (let i = 0; i < k.p.length; i += 3) pts.push([k.p[i], k.p[i + 2]]); for (const [w, col] of [[k.w + 1.6, C.edge], [k.w, C.path]]) { g.beginPath(); trace(pts); g.strokeStyle = col; g.lineWidth = w * s; g.stroke(); } }
  const named = new Set(places.flatMap(p => p.ids || []));
  const spot = (rings, col) => { poly(rings); g.fillStyle = col; g.fill('evenodd'); g.strokeStyle = INK; g.globalAlpha = .55; g.lineWidth = .7 * s; g.stroke(); g.globalAlpha = 1; };
  for (const b of data.buildings) if (!named.has(b.id)) spot(b.rings.map(toPts), C.house); for (const b of data.buildings) if (named.has(b.id)) spot(b.rings.map(toPts), C.named);
  for (const f of data.flats || []) { poly([toPts(f.ring)]); g.strokeStyle = C.named; g.lineWidth = 3 * s; g.stroke(); } // the running track
  spot([[[-416.2, 670.9], [-407, 667], [-396, 694], [-405.2, 698]]], C.named); // Power House
  return { canvas: c, s, x0, z0 };
}

// where the rowing race starts: a little red flag
const flag = (g, x, y, r) => { g.save(); g.translate(x, y); g.beginPath(); g.arc(0, 0, r * 1.35, 0, 7); g.fillStyle = PAPER; g.fill(); g.lineWidth = r * .16; g.strokeStyle = INK; g.stroke(); g.lineWidth = r * .2; g.lineCap = 'round'; g.beginPath(); g.moveTo(-r * .45, r * .8); g.lineTo(-r * .45, -r * .8); g.stroke(); g.beginPath(); g.moveTo(-r * .45, -r * .8); g.lineTo(r * .75, -r * .38); g.lineTo(-r * .45, r * .06); g.fillStyle = '#c8452a'; g.fill(); g.restore(); };
const arrow = (g, x, y, a, r) => { g.save(); g.translate(x, y); g.rotate(a); g.beginPath(); g.moveTo(0, -r); g.lineTo(r * .72, r * .8); g.lineTo(0, r * .42); g.lineTo(-r * .72, r * .8); g.closePath(); g.lineJoin = 'round'; g.lineWidth = r * .5; g.strokeStyle = PAPER; g.stroke(); g.fillStyle = INK; g.fill(); g.restore(); };

export function createMap({ data, field, trees, pave, places, player, small, onToggle, start }) {
  const base = paint(data, field, trees, pave, places, small), $ = id => document.getElementById(id), mini = $('mini'), mc = mini.querySelector('canvas'), mg = mc.getContext('2d'), panel = $('map'), fc = panel.querySelector('canvas'), fg = fc.getContext('2d'), dpr = () => Math.min(2, devicePixelRatio || 1);
  const SPAN = 95; // metres from you to the rim of the minimap
  let last = '';
  function draw() { // once a frame: a turned crop of the painted map, you in the middle, the way you look is up
    const px = Math.round(mc.clientWidth * dpr()); if (!px) return; if (mc.width !== px) { mc.width = mc.height = px; last = ''; }
    const { pos, state } = player, key = [pos.x.toFixed(1), pos.z.toFixed(1), state.camYaw.toFixed(2), state.yaw.toFixed(2)].join(); if (key === last) return; last = key;
    const h = px / 2, k = h / SPAN, a = state.camYaw; mg.setTransform(1, 0, 0, 1, 0, 0); mg.fillStyle = C.land; mg.fillRect(0, 0, px, px);
    mg.translate(h, h); mg.rotate(a); mg.scale(k / base.s, k / base.s); mg.drawImage(base.canvas, (base.x0 - pos.x) * base.s, (base.z0 - pos.z) * base.s);
    mg.setTransform(1, 0, 0, 1, 0, 0); arrow(mg, h, h, a - state.yaw, px * .058);
    if (start) { const u = px / mc.clientWidth, dx = (start[0] - pos.x) * k, dz = (start[1] - pos.z) * k, X = dx * Math.cos(a) - dz * Math.sin(a), Z = dx * Math.sin(a) + dz * Math.cos(a), l = Math.hypot(X, Z), f = Math.min(1, (h - 13 * u) / (l || 1)); flag(mg, h + X * f, h + Z * f, 8 * u); }
    const u = px / mc.clientWidth, nx = h + Math.sin(a) * (h - 13 * u), ny = h - Math.cos(a) * (h - 13 * u); mg.beginPath(); mg.arc(nx, ny, 9 * u, 0, 7); mg.fillStyle = PAPER; mg.fill(); mg.fillStyle = INK; mg.font = `600 ${12 * u}px ${getComputedStyle(document.body).fontFamily}`; mg.textAlign = 'center'; mg.textBaseline = 'middle'; mg.fillText('N', nx, ny + u);
  }

  // ---- the full map
  const v = { x: 0, z: 0, k: 1 }; let open = false; // centre in metres, pixels per metre
  const xs = places.map(p => p.at[0]), zs = places.map(p => p.at[1]), B = [Math.min(...xs) - 60, Math.min(...zs) - 60, Math.max(...xs) + 60, Math.max(...zs) + 60];
  const fitK = () => Math.min(fc.clientWidth / (B[2] - B[0]), fc.clientHeight / (B[3] - B[1])), fit = () => { v.x = (B[0] + B[2]) / 2; v.z = (B[1] + B[3]) / 2; v.k = fitK(); };
  const clamp = () => { v.k = Math.min(5, Math.max(fitK() * .75, v.k)); v.x = Math.min(field.x0 + field.W, Math.max(field.x0, v.x)); v.z = Math.min(field.z0 + field.D, Math.max(field.z0, v.z)); };
  function full() {
    if (!open) return; const u = dpr(), w = fc.clientWidth, h = fc.clientHeight; if (!w || !h) return; if (fc.width !== Math.round(w * u) || fc.height !== Math.round(h * u)) { fc.width = Math.round(w * u); fc.height = Math.round(h * u); }
    const low = small ? 30 : 14, X = x => w / 2 + (x - v.x) * v.k, Z = z => h / 2 + (z - v.z) * v.k, f = getComputedStyle(document.body).fontFamily;
    fg.setTransform(u, 0, 0, u, 0, 0); fg.fillStyle = C.land; fg.fillRect(0, 0, w, h); fg.imageSmoothingQuality = 'high'; fg.drawImage(base.canvas, X(base.x0), Z(base.z0), base.canvas.width / base.s * v.k, base.canvas.height / base.s * v.k);
    const px = X(player.pos.x), pz = Z(player.pos.z), used = [[px - 13, pz - 13, px + 13, pz + 13]]; if (start) { const a = X(start[0]), b = Z(start[1]); used.push([a - 14, b - 14, a + 14, b + 14]); } fg.textAlign = 'center'; fg.textBaseline = 'middle'; fg.lineJoin = 'round';
    for (const p of [...places].sort((a, b) => a.tier - b.tier)) { // biggest names first; one that would cover another waits until you zoom in
      const size = p.tier === 1 ? 16 : 14; fg.font = `600 ${size}px ${f}`; const words = p.name.split(' '), wide = fg.measureText(p.name).width > 105 && words.length > 1, cut = Math.ceil(words.length / 2), rows = wide ? [words.slice(0, cut).join(' '), words.slice(cut).join(' ')] : [p.name];
      const tw = Math.max(...rows.map(r => fg.measureText(r).width)) / 2 + 3, th = rows.length * size * .55 + 2, cx = X(p.at[0]), cz = Z(p.at[1]);
      if (cx + tw < 0 || cz + th < 0 || cx - tw > w || cz - th > h) continue;
      const spot = [[0, 0], [0, -th - 9], [0, th + 9], [tw + 9, 0], [-tw - 9, 0]].map(([a, b]) => [cx + a, cz + b]).find(([a, b]) => a - tw > 2 && a + tw < w - 2 && b - th > 2 && b + th < h - 2 && !used.some(q => a - tw < q[2] && a + tw > q[0] && b - th < q[3] && b + th > q[1])); if (!spot) continue;
      used.push([spot[0] - tw, spot[1] - th, spot[0] + tw, spot[1] + th]);
      rows.forEach((r, i) => { const y = spot[1] + (i - (rows.length - 1) / 2) * size * 1.08; fg.strokeStyle = 'rgb(243 232 207 / .92)'; fg.lineWidth = 4; fg.strokeText(r, spot[0], y); fg.fillStyle = INK; fg.fillText(r, spot[0], y); });
    }
    if (start) flag(fg, X(start[0]), Z(start[1]), 9);
    arrow(fg, px, pz, -player.state.yaw, 11);
    const m = [50, 100, 200, 500].find(q => q * v.k > 60) || 500, l = m * v.k; fg.strokeStyle = INK; fg.lineWidth = 2; fg.beginPath(); fg.moveTo(16, h - 24 - low); fg.lineTo(16, h - 18 - low); fg.lineTo(16 + l, h - 18 - low); fg.lineTo(16 + l, h - 24 - low); fg.stroke(); fg.font = `600 13px ${f}`; fg.textAlign = 'left'; fg.lineWidth = 4; fg.strokeStyle = 'rgb(243 232 207 / .92)'; fg.strokeText(`${m} m`, 16, h - 34 - low); fg.fillStyle = INK; fg.fillText(`${m} m`, 16, h - 34 - low);
  }
  const zoom = (f, cx = fc.clientWidth / 2, cy = fc.clientHeight / 2) => { const ox = v.x + (cx - fc.clientWidth / 2) / v.k, oz = v.z + (cy - fc.clientHeight / 2) / v.k; v.k *= f; clamp(); v.x = ox - (cx - fc.clientWidth / 2) / v.k; v.z = oz - (cy - fc.clientHeight / 2) / v.k; clamp(); full(); };
  const show = on => { if (on === open) return; open = on; panel.hidden = !on; onToggle?.(on); if (on) { fit(); full(); panel.querySelector('.close').focus({ preventScroll: true }); } else mini.blur(); };
  const fingers = new Map();
  fc.addEventListener('pointerdown', e => { try { fc.setPointerCapture(e.pointerId); } catch { /* already gone */ } fingers.set(e.pointerId, [e.offsetX, e.offsetY]); });
  fc.addEventListener('pointermove', e => {
    const p = fingers.get(e.pointerId); if (!p) return; const o = [...fingers].find(([id]) => id !== e.pointerId)?.[1], q = [e.offsetX, e.offsetY]; fingers.set(e.pointerId, q);
    const n = o ? 2 : 1; v.x -= (q[0] - p[0]) / v.k / n; v.z -= (q[1] - p[1]) / v.k / n; clamp();
    if (o) zoom(Math.hypot(q[0] - o[0], q[1] - o[1]) / (Math.hypot(p[0] - o[0], p[1] - o[1]) || 1), (q[0] + o[0]) / 2, (q[1] + o[1]) / 2); else full();
  });
  for (const t of ['pointerup', 'pointercancel']) fc.addEventListener(t, e => fingers.delete(e.pointerId));
  fc.addEventListener('wheel', e => { e.preventDefault(); zoom(Math.exp(-e.deltaY * (e.ctrlKey ? .01 : .0016)), e.offsetX, e.offsetY); }, { passive: false });
  mini.addEventListener('click', () => show(true)); panel.querySelector('.close').addEventListener('click', () => show(false)); panel.querySelector('.in').addEventListener('click', () => zoom(1.5)); panel.querySelector('.out').addEventListener('click', () => zoom(1 / 1.5));
  panel.addEventListener('click', e => { if (e.target === panel) show(false); }); addEventListener('resize', () => { if (open) { clamp(); full(); } }); document.fonts?.ready.then(() => { last = ''; full(); });
  return { draw, show, zoom, view: v, get open() { return open; } };
}
