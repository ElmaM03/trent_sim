// late.js: Late for Class. Remy on Faryon Bridge starts it, everyone on campus is asked along, and after 20 seconds a building is drawn:
// first one there wins, by any path. Runners can punch each other, which stuns for a moment. The winner may fly for a minute.
// campus.js keeps the game and passes messages; this file is what you see and do. Computer runners make up the numbers to four.
import * as THREE from 'three';
import { createCampus, nameOf, WAIT, COUNT, LIMIT } from './campus.js';
import { createFx } from './fx.js';
import { findWay } from './nav.js';
import { gapTo } from './places.js';
import { rng } from './geom.js';

const $ = id => document.getElementById(id), MEET = [-68, 33], FUEL = 60, STUN = .3, SAFE = 1.2, REACH = 2.2; // FUEL: seconds of flight for the winner; SAFE: how long after a hit nobody can hit you again
// 200 to 620 m on foot from the meeting place, all checked to be reachable
const CLASSES = ['Athletics Centre', 'Wenjack Theatre', 'Otonabee College', 'Gzowski College', 'Science Complex', 'DNA Building', 'Life & Health Sciences', 'Environmental Science Centre', 'Chemical Sciences', 'Nozhem Theatre', 'Benedict Gathering Place', 'Child Care Centre', 'Archaeology Centre', 'Crime Scene Facility', 'Mackenzie House'];
const F = { punch: 1, stun: 2, fly: 4, away: 8 }, nth = n => n + (n % 100 > 10 && n % 100 < 14 ? 'th' : ['th', 'st', 'nd', 'rd'][n % 10] || 'th'), clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, turn = a => Math.atan2(Math.sin(a), Math.cos(a));

export function createLate({ scene, player, crowd, places, small, banner, can, clear, away, canvas }) {
  const fx = createFx(small), st = player.state, body = document.body.classList, spare = [...crowd.runners], shown = new Map(), dest = CLASSES.map(n => places.find(p => p.name === n)).filter(Boolean); scene.add(fx.group);
  let game = null, inside = false, target = null, way = null, finder = null, bots = [], sent = 0, place = 0, told = '', invited = 0, refused = 0, cool = 0, safe = 0, said = 0, boardOff = 0, count = -1, was = false, trail = 0, quiet = 0, boardOn = 0;
  const T = () => game ? (performance.now() - game.t0) / 1000 : 0, seat = i => { const a = i * 2.4, r = 1.6 + 1.15 * Math.sqrt(i); return [MEET[0] + Math.cos(a) * r, MEET[1] + Math.sin(a) * r * .8]; };
  const arrived = (p, x, z) => gapTo(p, x, z) < 6 || Math.hypot(x - p.go[0], z - p.go[1]) < 4;

  const campus = createCampus({ game: sync, hit: struck, tick, people() { for (const [u, r] of shown) if (u > 0 && !campus.people.has(u)) drop(u); for (const [u, p] of campus.people) { if (u === campus.me) continue; const r = shown.get(u) || take(u, p[0], p[1], p[2]); if (r) { r.net = p; r.seen = performance.now(); } } },
    near: (u, p) => { const g = campus.game, d = g && dest[g.seed % dest.length]; if (u === campus.me) return true; return !!p && !!d && (gapTo(d, p[0], p[2]) < 16 || Math.hypot(p[0] - d.go[0], p[2] - d.go[1]) < 14); } });
  function take(u, x, y, z) { const r = spare.pop(); if (!r) return null; crowd.dress(r, u < 0 ? 77 - u * 13 : u); Object.assign(r, { id: u, x, y, z, yaw: 0, off: false, net: null, step: 0, speed: 0, lean: 0, punch: 0, fly: 0, roll: 0, stun: 0, kx: 0, kz: 0 }); shown.set(u, r); return r; }
  function drop(u) { const r = shown.get(u); if (!r) return; shown.delete(u); r.off = true; r.net = null; spare.push(r); }

  // ---- the course of a game
  function sync(g) {
    const fresh = g && (!game || game.g !== g.g); if (fresh) { reset(); } const old = game; game = g; const mine = !!g?.in.includes(campus.me), i = g ? g.done.findIndex(d => d[0] === campus.me) : -1;
    if (fresh) target = dest[g.seed % dest.length];
    if (mine && !inside && !place && i < 0 && T() < COUNT) enter();
    if (inside && i >= 0) finish(i + 1, g);
    else if (inside && !mine) leave(g ? '' : 'Class has started without you'); // out of time
    if (g?.done.length && (place || inside)) board(g); if (!g && old && inside) leave('Class has started without you');
    invite();
  }
  const reset = () => { for (const b of bots) drop(b.id); bots = []; way = finder = null; sent = place = 0; count = -1; boardOn = 0; $('board').hidden = true; };
  function enter() {
    inside = true; clear(); $('invite').hidden = true; body.add('late'); $('late').hidden = false; $('board').hidden = true; st.grounded = true; told = ''; $('banner').classList.remove('on');
    const v = $('veil'), p = seat(Math.max(0, game.in.indexOf(campus.me))); v.style.transition = 'none'; v.style.opacity = 1; player.go(...p); player.look(-1.2, -.12); st.yaw = -1.2; setTimeout(() => { v.style.transition = 'opacity .5s'; v.style.opacity = 0; setTimeout(() => { v.style.transition = ''; }, 520); }, 160);
  }
  function leave(why = '') { if (!inside) return; inside = false; st.held = st.grounded = false; fx.beam.visible = false; body.remove('late'); $('late').hidden = true; say(''); if (why) { banner(why, target ? `It was in ${target.name}` : ''); } }
  function finish(n, g) {
    place = n; quiet = performance.now() + 5200; const s = g.done[n - 1][1]; leave(); if (n === 1) { st.fuel = FUEL; fx.spark(player.pos.x, player.pos.y + 1, player.pos.z, 40, 2.4); banner('You won! Now you can fly', body.contains('touch') ? 'Hold Fly to take off, then steer with your thumbs' : 'Press Space to take off'); $('flyKeys').hidden = false; } else banner(`You came ${nth(n)}`, `${clock(s)} to ${target.name}`);
  }
  const due = b => { let a = 1, z = 400; for (let i = 0; i < 30; i++) { const m = (a + z) / 2; if (track(b, m) < way.end) a = m; else z = m; } return z; };
  function board(g) { const list = [...g.done, ...(place && way?.p.length > 1 ? bots.filter(b => !g.done.some(d => d[0] === b.id)).map(b => [b.id, due(b)]).sort((a, b) => a[1] - b[1]) : [])], rows = list.map(([u, s], i) => { const e = document.createElement('div'), a = document.createElement('span'), b = document.createElement('span'); e.className = 'line' + (u === campus.me ? ' you' : ''); a.textContent = `${i + 1}  ${u === campus.me ? 'You' : nameOf(u)}`; b.textContent = clock(s); e.append(a, b); return e; }); $('boardTitle').textContent = `Class in ${target.name}`; $('boardList').replaceChildren(...rows); const wait = innerWidth < 700 ? Math.max(0, quiet - performance.now()) : 0; $('board').hidden = inside || wait > 0; boardOn = wait > 0 ? performance.now() + wait : 0; boardOff = performance.now() + wait + 14000; } // on a phone the message comes first, there is no room for both
  const open = () => { if (game && (T() >= 0 || inside)) { banner('A race is already running', 'Come back in a minute'); return; } campus.act(game ? { t: 'join', g: game.g } : { t: 'open' }); };
  const accept = () => { if (!game || $('invite').hidden) return; $('invite').hidden = true; if (T() < -.3) campus.act({ t: 'join', g: game.g }); }, decline = () => { if ($('invite').hidden) return; refused = game?.g; $('invite').hidden = true; };
  const quit = () => { if (!inside || !game) return; campus.act({ t: 'out', g: game.g }); leave(); };
  function invite() { const yes = !!game && !inside && !place && T() < -1 && refused !== game.g && game.by !== campus.me && !game.in.includes(campus.me) && can(); if (yes === $('invite').hidden) $('invite').hidden = !yes; if (yes) { const s = Math.ceil(-T()), n = `${nameOf(game.by)} started a race`; if (invited !== s + n) { invited = s + n; $('inviteWho').textContent = n; $('inviteWhen').textContent = `Late for Class: be first to a surprise building. Starts in ${s} s.`; } } }

  // ---- computer runners: they follow a real walking route, each at their own pace
  function tick() {
    if (!game || !target) return; const need = inside || campus.host || campus.alone || !campus.linked;
    if (need && !way && !finder) finder = findWay(player, MEET, target.go);
    if (finder && document.hidden) think(40);
    if (game.b > 0 && !bots.length && T() < COUNT + LIMIT) { const r = rng(game.seed); bots = Array.from({ length: game.b }, (_, i) => ({ id: -1 - i, V: 6.3 + r() * 1.5, side: (r() - .5) * 1.6, late: 0, w: r() * 6.28, from: seat(game.in.length + i), s: 0 })); for (const b of bots) { const y = player.surface(...b.from, Infinity), q = take(b.id, b.from[0], y, b.from[1]); if (q) q.yaw = -1.2; } }
    if (way && T() > COUNT) for (const b of bots) if (!b.done && track(b, T() - COUNT) >= way.end) { b.done = true; campus.bot(b.id, T() - COUNT); }
  }
  const think = ms => { const t = performance.now(); while (finder && performance.now() - t < ms) { const r = finder.next(); if (r.done) { finder = null; const p = r.value; way = { p, at: [0], end: 1e9 }; for (let i = 1; i < p.length; i++) way.at.push(way.at[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); if (p.length < 2) return; const L = way.at.at(-1); way.end = L; for (let s = L; s > 0; s -= 1) { const q = along(s); if (!arrived(target, q[0], q[1])) break; way.end = s; } } } };
  const track = (b, t) => { const u = Math.max(0, t - .25 - .15 * -b.id - b.late); return Math.max(0, b.V * (u - .5 * (1 - Math.exp(-u / .5))) + 1.5 * Math.sin(u * .3 + b.w) - 1.5 * Math.sin(b.w)); };
  function along(s) { const { p, at } = way; let i = 1; while (i < p.length - 1 && at[i] < s) i++; const a = p[i - 1], b = p[i], k = Math.min(1, Math.max(0, (s - at[i - 1]) / (at[i] - at[i - 1] || 1))); return [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k, Math.atan2(-(b[0] - a[0]), -(b[1] - a[1]))]; }
  function runBot(b, r, dt) {
    if (!way || way.p.length < 2) return; const s = Math.min(way.end, track(b, T() - COUNT)), q = along(s), c = Math.cos(q[3]) * b.side, d = -Math.sin(q[3]) * b.side, k = Math.min(1, s / 12); let x = q[0] + c, z = q[1] + d; if (!player.clear(x, z, player.surface(x, z, q[2]))) { x = q[0]; z = q[1]; }
    r.kx *= Math.exp(-3 * dt); r.kz *= Math.exp(-3 * dt); x = b.from[0] + (x - b.from[0]) * k + r.kx; z = b.from[1] + (z - b.from[1]) * k + r.kz; const v = dt > 0 ? Math.max(0, s - b.s) / dt : 0; b.s = s; const e = Math.min(1, dt * 9); r.x += (x - r.x) * e; r.z += (z - r.z) * e; const y = player.surface(r.x, r.z, Math.max(q[2], r.y)); r.y += (y - r.y) * Math.min(1, dt * 14); move(r, v, s > 0 ? q[3] : -1.2, dt);
    // a rival right beside you may take a swing
    if (inside && T() > COUNT && !b.done && r.stun <= 0 && performance.now() > (b.swing || 0) && Math.hypot(r.x - player.pos.x, r.z - player.pos.z) < 1.5 && Math.abs(r.y - player.pos.y) < 1.5) { b.swing = performance.now() + 2500; if (Math.random() < .4) { r.punch = 1; hurt(player.pos.x - r.x, player.pos.z - r.z); } }
  }
  function move(r, v, yaw, dt) { r.speed += (v - r.speed) * Math.min(1, dt * 10); r.phase = (r.phase + r.speed * dt / (r.speed > 5 ? 3.6 : 1.6)) % 1; r.step += ((r.speed < .3 ? 0 : r.speed > 5 ? 1.3 : .75) - r.step) * Math.min(1, dt * 10); r.yaw += turn(yaw - r.yaw) * Math.min(1, dt * 9); }
  function runPeer(r, dt) { // carry on the way they were going until the next message, then ease onto it
    const [x, y, z, h, v, f] = r.net, age = Math.min(.35, (performance.now() - r.seen) / 1000), X = x - Math.sin(h) * v * age, Z = z - Math.cos(h) * v * age, far = Math.hypot(X - r.x, Z - r.z) > 14, e = far ? 1 : Math.min(1, dt * 9); r.off = !!(f & F.away); r.x += (X - r.x) * e; r.z += (Z - r.z) * e; r.y += (y - r.y) * e; const fly = f & F.fly ? 1 : 0; r.fly += (fly * Math.min(1, .3 + v / 14) - r.fly) * Math.min(1, dt * 6); r.roll += (fly * Math.max(-.7, Math.min(.7, turn(h - r.yaw) * 2)) - r.roll) * Math.min(1, dt * 5); move(r, fly ? 0 : v, h, dt); if (f & F.punch && r.punch < .3 && !r.swung) { r.punch = 1; } r.swung = !!(f & F.punch); if (fly && v > 5 && Math.random() < dt * 30) fx.spark(r.x, r.y + .9, r.z, 1);
  }

  // ---- punching
  function punch() {
    const t = T(), now = performance.now(); if (!inside || st.paused || st.held || st.stun > 0 || now < cool || (t >= 0 && t < COUNT)) return; cool = now + 550; st.punch = 1; let best = null, bd = REACH; const fx0 = -Math.sin(st.yaw), fz0 = -Math.cos(st.yaw), { pos } = player;
    for (const [u, r] of shown) { if (r.off || (u > 0 && !game.in.includes(u))) continue; const dx = r.x - pos.x, dz = r.z - pos.z, d = Math.hypot(dx, dz); if (d < bd && Math.abs(r.y - pos.y) < 1.5 && (dx * fx0 + dz * fz0) > .1 * d) { bd = d; best = [u, dx / (d || 1), dz / (d || 1)]; } }
    if (!best) return; const h = { t: 'hit', g: game.g, to: best[0], x: +best[1].toFixed(3), z: +best[2].toFixed(3) }; knocked(h); campus.act(h);
  }
  function knocked(h) { const r = shown.get(h.to), now = performance.now(); if (!r || now < (r.safe || 0)) return; r.safe = now + SAFE * 1000; r.stun = STUN; r.sway = -Math.sin(r.yaw) * h.x - Math.cos(r.yaw) * h.z > 0 ? -.36 : .42; fx.stun(r, STUN); r.kx = h.x * .9; r.kz = h.z * .9; const b = bots.find(q => q.id === h.to); if (b) b.late += STUN + .25; }
  function hurt(x, z) { const now = performance.now(), d = Math.hypot(x, z) || 1; if (now < safe || st.held) return; safe = now + SAFE * 1000; player.knock(x / d, z / d, STUN); fx.stun(player, STUN); }
  function struck(h) { if (!game) return; const a = shown.get(h.from); if (h.to === campus.me) { if (a) a.punch = 1; if (inside) hurt(h.x, h.z); } else if (h.from !== campus.me) { if (a) a.punch = 1; knocked(h); } }

  const say = (a, b = '') => { const k = a + '|' + b; if (told === k) return; told = k; $('lateSay').firstElementChild.textContent = a; $('lateSay').lastElementChild.textContent = b; };
  let line = ''; const top = (...v) => { const k = v.join('|'); if (k === line) return; line = k; ['latePlace', 'lateGap', 'lateTime'].forEach((id, i) => { $(id).textContent = v[i]; }); };
  function hud() {
    const t = T(); if (t < 0) { const n = game.in.length; top('Late for Class', n === 1 ? 'Just you so far' : `${n} runners here`, `Starts in ${Math.ceil(-t)} s`); said = 0; st.held = false; const { pos } = player; if (Math.hypot(pos.x - MEET[0], pos.z - MEET[1]) > 17 && t < -1) say('Stay on the plaza', 'The race starts here'); else say(''); return; }
    fx.beam.visible = true; fx.beam.position.set(target.go[0], player.surface(...target.go, Infinity) - 1, target.go[1]);
    if (t < COUNT) { const c = Math.ceil(COUNT - t); if (count < 0) { count = 0; const { pos } = player; player.ground(); if (Math.hypot(pos.x - MEET[0], pos.z - MEET[1]) > 9) player.go(...seat(Math.max(0, game.in.indexOf(campus.me)))); const yaw = Math.atan2(pos.x - target.go[0], pos.z - target.go[1]); player.look(yaw, -.1); st.yaw = yaw; } st.held = true; say(`Class is in ${target.name}`, String(c)); top('Get ready', target.name, target.bank); return; }
    st.held = false; if (t < COUNT + 1.2) say('Go!'); else say('');
    const { pos } = player, gap = Math.max(0, gapTo(target, pos.x, pos.z)), ahead = [...shown].filter(([u, r]) => (u < 0 || game.in.includes(u)) && !game.done.some(d => d[0] === u) && gapTo(target, r.x, r.z) < gap).length + game.done.length; const all = game.in.length + Math.max(0, game.b);
    top(`${nth(ahead + 1)} of ${all}`, `${Math.round(gap / 5) * 5} m to ${target.name}`, clock(Math.max(0, t - COUNT)));
    if (arrived(target, pos.x, pos.z) && performance.now() - sent > 2500) { sent = performance.now(); campus.act({ t: 'done', g: game.g, s: t - COUNT }); }
  }

  addEventListener('keydown', e => { if (e.repeat || e.metaKey || e.ctrlKey) return; if (!$('invite').hidden) { if (e.code === 'KeyY') { e.preventDefault(); e.stopImmediatePropagation(); return accept(); } if (e.code === 'KeyN') { e.preventDefault(); return decline(); } } if (inside && (e.code === 'KeyE' || e.code === 'KeyR')) punch(); }, true);
  $('yes').addEventListener('click', accept); $('no').addEventListener('click', decline); $('lateQuit').addEventListener('click', quit); $('punch').addEventListener('pointerdown', e => { e.preventDefault(); punch(); }); $('boardClose').addEventListener('click', () => { $('board').hidden = true; });

  let fuel = ''; return { campus, fx, open, accept, quit, punch, shown, get on() { return inside; }, get game() { return game; }, get target() { return target; }, get way() { return way; }, get bots() { return bots; }, get T() { return T(); }, get quiet() { return performance.now() < quiet; }, dest,
    start() { campus.start(); },
    update(dt, live) {
      if (live) { const { pos } = player, gone = away(); campus.at([+pos.x.toFixed(2), +pos.y.toFixed(2), +pos.z.toFixed(2), +turn(st.yaw).toFixed(2), +Math.min(60, st.speed || 0).toFixed(1), (st.punch > .2 ? F.punch : 0) | (st.stun > 0 ? F.stun : 0) | (st.fly ? F.fly : 0) | (gone ? F.away : 0)]); }
      if (finder) think(small ? 2 : 3); for (const [u, r] of shown) { r.stun = Math.max(0, r.stun - dt); r.punch = Math.max(0, r.punch - dt * 3.6); r.lean += ((r.stun > 0 ? r.sway || .42 : 0) - r.lean) * Math.min(1, dt * (r.stun > 0 ? 22 : 9)); if (u < 0) { const b = bots.find(q => q.id === u); if (b) runBot(b, r, dt); } else if (r.net) runPeer(r, dt); }
      if (!game && bots.length && !(bots.some(b => { const r = shown.get(b.id); return r && Math.hypot(r.x - player.pos.x, r.z - player.pos.z) < 60; }) && performance.now() < boardOff)) { for (const b of bots) drop(b.id); bots = []; }
      if (inside && game) hud(); invite(); if (!inside && fx.beam.visible) fx.beam.visible = false; if (boardOn && performance.now() > boardOn) { boardOn = 0; $('board').hidden = inside; } if (!$('board').hidden && performance.now() > boardOff) $('board').hidden = true;
      if (st.fly && st.speed > 4) { trail += dt * st.speed * 1.6; const n = Math.floor(trail); if (n) { trail -= n; const { pos } = player; fx.spark(pos.x + Math.sin(st.yaw) * .9, pos.y + .9, pos.z + Math.cos(st.yaw) * .9, Math.min(4, n), .5); } }
      const has = st.fuel > 0 && !inside; if (has !== was) { was = has; body.toggle('winged', has); $('fuel').hidden = !has; $('jump').textContent = has ? 'Fly' : 'Jump'; if (!has && !inside) banner('Back to walking', 'Win again to fly again'); } if (has) { const s = String(Math.ceil(st.fuel)); if (s !== fuel) { fuel = s; $('fuelLeft').textContent = `${s} s of flight`; $('fuelBar').style.transform = `scaleX(${st.fuel / FUEL})`; } }
      fx.update(dt);
    } };
}
