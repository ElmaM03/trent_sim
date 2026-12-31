// race.js: the 500 m rowing race on the Otonabee, from upstream of the Rowing Club to just before Faryon Bridge.
// You row by timing: press again as the marker reaches the green, which jumps to a new spot on the bar after every stroke. In time is fast, too soon catches a crab, too late loses the run.
// Solo rivals and empty online lanes are rowed by a formula of the race clock alone, so every browser sees them in the same place.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { createBoat, createRings, createSpray, boatMaterial, part, DRIVE } from './boat.js';
import { createNet, CREW } from './net.js';
import { rng } from './geom.js';
import { U } from './look.js';

const $ = id => document.getElementById(id), LEN = 500, LANES = [-10.5, -3.5, 3.5, 10.5], END = 55; // END: the finish, in metres south of the origin
const LEVEL = { easy: 4.25, steady: 5.1, fast: 5.8 }, NAMES = { easy: 'Learn-to-row crew', steady: 'Club crew', fast: 'Varsity crew' };
const LOOKS = [ // lane colours; yours is always the yellow sweater
  { hull: '#efe9da', trim: '#a9492c', top: '#a9492c', hat: '#7d2f2f', blade: '#a9492c', skin: '#b97f57' }, { hull: '#efe9da', trim: '#3d5a80', top: '#3d5a80', hat: '#2e3f5c', blade: '#3d5a80', skin: '#8d5a3b', hair: '#1d1a1c' },
  { hull: '#efe9da', trim: '#6f5a8c', top: '#7a4b8c', hat: '#54386b', blade: '#7a4b8c', skin: '#f0c6a4', hair: '#8c3f22' }, { hull: '#efe9da', trim: '#46708a', top: '#4b8a8c', hat: '#2f5f68', blade: '#4b8a8c', skin: '#6f4630', hair: '#2b211c' }];
const MINE = { hull: '#f6f1e2', trim: '#2f6b4a', top: '#d9a441', hat: '#2f6b4a', blade: '#2f6b4a' };
const TEMPO = [.15, 2.5]; // each perfect stroke speeds the marker up by this much, to this limit
const PERFECT = .13, GOOD = .3, BAR = 2.9, BEAT = 1.9, // seconds: the two greens either side of dead on, the whole bar, and the average stroke
   clock = s => `${Math.floor(s / 60)}:${(s % 60).toFixed(1).padStart(4, '0')}`, nth = n => ['1st', '2nd', '3rd', '4th'][n - 1], turn = a => Math.atan2(Math.sin(a), Math.cos(a));

function course(isWater) { // the middle of the river, smoothed, measured back from the finish
  let mid = []; for (let z = END - 60; z <= 640; z += 8) { let best = null, s = null; for (let x = -420; x <= 100; x += 2) { const w = isWater(x, z); if (w && s === null) s = x; if (s !== null && (!w || x === 100)) { if (!best || x - s > best[1] - best[0]) best = [s, x]; s = null; } } mid.push([best ? (best[0] + best[1]) / 2 : mid.at(-1)[0], z]); }
  for (let k = 0; k < 6; k++) mid = mid.map((p, i) => i && i < mid.length - 1 ? [(mid[i - 1][0] + p[0] * 2 + mid[i + 1][0]) / 4, p[1]] : p);
  mid.reverse(); const run = [0]; for (let i = 1; i < mid.length; i++) run[i] = run[i - 1] + Math.hypot(mid[i][0] - mid[i - 1][0], mid[i][1] - mid[i - 1][1]);
  const e = mid.findIndex(p => p[1] <= END), zero = run[e] - LEN, seg = s => { let i = 1; while (i < run.length - 1 && run[i] < s + zero) i++; return i; };
  const at = (s, off = 0) => { const i = seg(s), a = mid[i - 1], b = mid[i], l = run[i] - run[i - 1], t = (s + zero - run[i - 1]) / l, dir = k => { const p = mid[Math.max(0, k - 1)], q = mid[Math.min(mid.length - 1, k + 1)], m = Math.hypot(q[0] - p[0], q[1] - p[1]); return [(q[0] - p[0]) / m, (q[1] - p[1]) / m]; }, u = dir(i - 1), v = dir(i), dx = u[0] + (v[0] - u[0]) * t, dz = u[1] + (v[1] - u[1]) * t, m = Math.hypot(dx, dz);
    return { x: a[0] + (b[0] - a[0]) * t - dz / m * off, z: a[1] + (b[1] - a[1]) * t + dx / m * off, h: Math.atan2(-dx, -dz) }; };
  const find = (x, z, near) => { let s = near; for (let k = 0; k < 4; k++) { const p = at(s); s += (x - p.x) * -Math.sin(p.h) + (z - p.z) * -Math.cos(p.h); } const p = at(s); return [s, (x - p.x) * Math.cos(p.h) - (z - p.z) * Math.sin(p.h)]; };
  return { at, find };
}

function props(path, y) { // lane buoys, and a string of flags at the start and the finish
  const g = new THREE.Group(), M = boatMaterial(), one = part(new THREE.SphereGeometry(.24, 10, 7), '#ffffff'); one.setAttribute('aTint', new THREE.BufferAttribute(new Float32Array(one.attributes.position.count).fill(1), 1));
  const list = []; for (const o of [-14, -7, 0, 7, 14]) for (let s = 0; s <= LEN; s += 20) list.push([s, o]); const m = new THREE.InstancedMesh(one, M, list.length), X = new THREE.Matrix4(), c = new THREE.Color();
  list.forEach(([s, o], i) => { const p = path.at(s, o); m.setMatrixAt(i, X.makeTranslation(p.x, y(p.x, p.z) + .06, p.z)); m.setColorAt(i, c.set(s >= LEN - 100 ? '#c8452a' : s % 100 ? '#f3e8cf' : '#e0a030')); }); m.frustumCulled = false; g.add(m);
  const parts = [], put = (q, col) => parts.push(part(q, col));
  for (const [s, cols] of [[0, ['#2f6b4a', '#f3e8cf']], [LEN, ['#c8452a', '#f3e8cf', '#e0a030']]]) { const p = path.at(s), H = 5.4, base = y(p.x, p.z), T = q => q.rotateY(p.h).translate(p.x, base, p.z);
    for (const e of [-17, 17]) { put(T(new THREE.CylinderGeometry(.09, .11, H + 1, 8).translate(e, H / 2 - .5, 0)), '#efe6d2'); put(T(new THREE.CylinderGeometry(.8, .95, .4, 14).translate(e, .05, 0)), cols[0]); put(T(new THREE.SphereGeometry(.17, 10, 7).translate(e, H + .05, 0)), cols[0]); }
    const n = 34, sag = t => H - .15 - 1.1 * (1 - (2 * t - 1) ** 2); for (let i = 0; i < n; i++) { const t0 = i / n, t1 = (i + 1) / n, a = -17 + 34 * t0, b = -17 + 34 * t1, ya = sag(t0), yb = sag(t1); put(T(new THREE.BoxGeometry(Math.hypot(b - a, yb - ya), .03, .03).rotateZ(Math.atan2(yb - ya, b - a)).translate((a + b) / 2, (ya + yb) / 2, 0)), '#efe6d2'); put(T(new THREE.ConeGeometry(.36, .75, 4).rotateY(Math.PI / 4).rotateX(Math.PI).scale(1, 1, .12).translate((a + b) / 2, (ya + yb) / 2 - .38, 0)), cols[i % cols.length]); } }
  const f = new THREE.Mesh(mergeGeometries(parts), M); f.frustumCulled = false; g.add(f); return g;
}

export function createRace({ scene, camera, player, canvas, heightAt, isWater, home, onStamp, onPlay }) {
  const path = course(isWater), group = new THREE.Group(), rings = createRings(), spray = createSpray(rings.time); group.visible = false; group.add(props(path, heightAt), rings.mesh, spray.mesh); scene.add(group);
  let mode = 'off', boats = [], me = null, T = 0, t0 = 0, seed = 0, level = 'steady', code = '', net = null, streak = 0, best10 = 0, camH = 0, wide = 0, sendAt = 0, said = 0, going = 0, real = 0;
  const saved = () => { try { return JSON.parse(localStorage.getItem('trentsim.row')) || {}; } catch { return {}; } }, keep = o => { try { localStorage.setItem('trentsim.row', JSON.stringify({ ...saved(), ...o })); } catch { /* private window */ } };
  const keys = new Set(), body = document.body.classList;

  // ---- the sheet: lobby, results, problems
  const sheet = (title, rows, buttons) => { $('sheetTitle').textContent = title; $('sheetBody').replaceChildren(...rows.map(r => { const e = document.createElement('div'); if (Array.isArray(r)) { e.className = 'line' + (r[2] ? ' you' : ''); r.slice(0, 2).forEach(v => { const s = document.createElement('span'); s.textContent = v; e.append(s); }); } else e.textContent = r; return e; }));
    const had = document.activeElement?.textContent, bs = buttons.map(([label, fn]) => { const b = document.createElement('button'); b.textContent = label; b.addEventListener('click', fn); return b; }); $('sheetButtons').replaceChildren(...bs); $('sheet').hidden = false; if (!body.contains('touch')) (bs.find(b => b.textContent === had) || bs[0])?.focus({ preventScroll: true }); };
  const fade = fn => { const v = $('veil'), id = ++going; v.style.transition = 'opacity .35s'; v.style.opacity = 1; setTimeout(() => { if (id !== going) return; fn(); v.style.opacity = 0; setTimeout(() => { if (id === going) v.style.transition = ''; }, 400); }, 380); };
  const say = (text, cls = '', hold = .8) => { const e = $('rowSay'); e.textContent = text; e.className = cls; said = hold; };
  const enter = () => { onPlay?.(); mode = mode === 'off' ? 'lobby' : mode; player.pause(true); document.exitPointerLock?.(); };

  // ---- setting up
  const pace = (b, t) => t <= 0 ? 0 : b.V * (t - 2.4 * (1 - Math.exp(-t / 2.4))) + 2.2 * Math.sin(t * .17 + b.w) * Math.min(1, t / 12);
  const crewTime = b => { let a = 40, z = 400; for (let i = 0; i < 40; i++) { const m = (a + z) / 2; if (pace(b, m) < LEN) a = m; else z = m; } return z; };
  function setup(list, mine) {
    clear(); const r = rng(seed); boats = list.map((o, i) => { const b = createBoat(i === mine ? MINE : LOOKS[i]), p = path.at(0, LANES[i]); group.add(b.group); return { ...o, i, model: b, me: i === mine, x: p.x, z: p.z, h: p.h, y: heightAt(p.x, p.z), v: 0, s: 0, n: 0, p: 1, since: 9, rate: BEAT, beat: BEAT, tempo: 1, hits: 0, time: null, V: LEVEL[o.level || 'steady'] * (.965 + r() * .06), w: r() * 6.28, wake: 0 }; });
    me = boats[mine]; camH = me.h; T = -4; t0 = performance.now(); streak = best10 = 0; keys.clear(); group.visible = true; player.rig.visible = false; mode = 'race'; body.add('racing'); $('race').hidden = false; $('sheet').hidden = true; $('ask').hidden = true; $('rowSay').textContent = ''; canvas.focus({ preventScroll: true }); follow(1);
  }
  const clear = () => { for (const b of boats) { group.remove(b.model.group); b.model.dispose(); } boats = []; me = null; };
  function solo(l) { level = l; enter(); net?.close(); real = 0; seed = Math.floor(Math.random() * 1e9); const mine = 1 + Math.floor(Math.random() * 2), r = rng(seed + 7), names = [...CREW]; fade(() => setup(LANES.map((_, i) => i === mine ? { name: 'You' } : { name: names.splice(Math.floor(r() * names.length), 1)[0], level: l, crew: true }), mine)); }
  function leave() { net?.close(); going++; mode = 'leaving'; $('sheet').hidden = true; $('race').hidden = true; fade(() => { clear(); group.visible = false; player.rig.visible = true; body.remove('racing'); mode = 'off'; player.go(...home); player.look(1.2, -.12); player.pause(false); canvas.focus({ preventScroll: true }); }); }

  // ---- online
  const link = () => { const u = new URL(location.href); u.search = ''; u.hash = ''; u.searchParams.set('row', code); return u.href; };
  const share = async e => { const b = e.currentTarget; try { if (body.contains('touch') && navigator.share) await navigator.share({ title: 'Trent Sim', text: 'Race me on the Otonabee', url: link() }); else { await navigator.clipboard.writeText(link()); b.textContent = 'Link copied'; } } catch (x) { if (x.name !== 'AbortError') prompt('Copy this link', link()); } };
  const lobby = o => { if (mode !== 'lobby') return; const n = o.seats.filter(v => v !== null).length, rows = o.seats.map((v, i) => [`Lane ${i + 1}`, v === null ? 'Open' : i === o.me ? `${CREW[v]} (you)` : CREW[v], i === o.me]);
    sheet(n > 1 ? `Starting in ${o.left ?? '...'}` : code ? 'Waiting for your friends' : 'Waiting for another rower', [...rows, n > 1 ? 'The club crew fills any open lanes.' : code ? 'Send them the link. The race starts once someone joins.' : 'Nobody else is here yet. You can wait, or race the club crew.'],
      [...(o.host && n > 1 ? [['Start now', () => net.start()]] : []), ...(code ? [['Copy the link', share]] : []), ...(n < 2 ? [['Race the club crew', () => solo('steady')]] : []), ['Back to the dock', leave]]); };
  const line = () => net ||= createNet({ lobby,
    go: o => { seed = o.seed; real = 1; const r = rng(seed), spare = CREW.map((_, i) => i).filter(i => !o.seats.includes(i)); setup(o.seats.map((v, i) => { const pick = spare[Math.floor(r() * spare.length)]; if (v === null) { spare.splice(spare.indexOf(pick), 1); return { name: CREW[pick], level: 'steady', crew: true }; } return { name: i === o.me ? 'You' : CREW[v], peer: i !== o.me }; }), o.me); },
    state: (i, m) => { const b = boats[i]; if (!b?.peer) return; b.net = { ...m, at: performance.now() }; if (m.n !== b.n) { b.n = m.n; b.p = 0; } }, end: (i, s) => { const b = boats[i]; if (b?.peer && b.time === null) { b.time = s; if (mode === 'done') results(); } },
    left: i => { const b = boats[i]; if (b?.peer) { b.gone = true; if (mode === 'done') results(); } },
    lost: why => { if (mode === 'race' || mode === 'done') { for (const b of boats) if (b.peer) b.gone = true; if (mode === 'done') results(); return; } if (mode !== 'lobby') return; sheet(why === 'full' ? 'That race is full' : why === 'lobby' ? 'The host left' : 'Could not connect', [why === 'offline' ? 'Online racing did not connect. Some school and work networks block it.' : 'You can try again, or race the club crew.'], [['Try again', () => online(code)], ['Race the club crew', () => solo('steady')], ['Back to the dock', leave]]); } });
  function online(c = '') { code = c; enter(); mode = 'lobby'; if (group.visible) { clear(); $('race').hidden = true; } sheet('Looking for rowers', ['Connecting...'], [['Race the club crew', () => solo('steady')], ['Back to the dock', leave]]); line().find(code); }
  const invite = () => online(Array.from(crypto.getRandomValues(new Uint8Array(6)), v => 'abcdefghjkmnpqrstuvwxyz23456789'[v % 31]).join(''));

  // ---- rowing
  function stroke() {
    if (mode !== 'race' || T < 0 || me.time !== null || me.since < .35 / me.tempo) return; const e = me.since - me.rate, ease = 1 / Math.sqrt(me.tempo); let q; // ease: the green gets a little tighter as you speed up
    if (!me.n) { q = 1; say('Go!', 'good'); } else if (Math.abs(e) <= PERFECT * ease) { streak++; q = 1 + Math.min(.08, streak * .01); say(streak > 2 ? `Perfect ×${streak}` : 'Perfect', 'best'); } else if (Math.abs(e) <= GOOD * ease) { streak = 0; q = .8; say(e < 0 ? 'Good, a touch early' : 'Good, a touch late', 'good'); } else if (e < 0) { streak = 0; q = .1; me.v *= .93; say('Too soon!', 'bad'); } else { streak = 0; q = .66; say(me.since > 4 ? 'Keep it going' : 'Late', 'bad'); }
    best10 = Math.max(best10, streak); if (streak >= 10) onStamp('perfect'); me.tempo = streak ? Math.min(TEMPO[1], me.tempo + TEMPO[0]) : q === .8 ? me.tempo : 1; // a good stroke holds your speed, a bad one loses it
    me.since = 0; me.p = 0; me.n++; me.q = q; me.beat = BEAT - Math.min(.25, streak * .025);
    const was = me.spot || BEAT; do me.spot = me.beat * (.66 + Math.random() * .64); while (Math.abs(me.spot - was) < .35); me.rate = me.spot / me.tempo; // the green never lands where it just was
  }
  const quit = () => { if (mode === 'race' || mode === 'done' || mode === 'lobby') leave(); };
  addEventListener('keydown', e => { if (mode === 'off' || e.metaKey || e.ctrlKey) return; if (e.code === 'Escape') { e.preventDefault(); quit(); return; } if (mode !== 'race') return; keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); if (!e.repeat) stroke(); } });
  addEventListener('keyup', e => keys.delete(e.code)); addEventListener('blur', () => keys.clear());
  $('row').addEventListener('pointerdown', e => { e.preventDefault(); stroke(); }); $('quit').addEventListener('click', quit);
  canvas.addEventListener('pointerdown', e => { if (mode === 'race' && e.pointerType !== 'mouse' && e.clientX > innerWidth / 2) stroke(); });

  function mine(b, dt) {
    b.since += dt; b.p = Math.min(1, b.since / b.rate); const L = keys.has('KeyA') || keys.has('ArrowLeft'), R = keys.has('KeyD') || keys.has('ArrowRight'), st = Math.max(-1, Math.min(1, (L ? 1 : 0) - (R ? 1 : 0) - player.stick.x));
    b.steer = (b.steer || 0) + (st - (b.steer || 0)) * Math.min(1, dt * 5); const push = b.n && b.p < DRIVE && b.time === null ? 1.62 * (.96 + .16 * (b.tempo - 1)) * b.q / (b.beat * DRIVE) : 0;
    b.v = Math.max(0, b.v + (push - (.0205 + .006 * Math.abs(b.steer)) * b.v * b.v - .03 * b.v - (b.time !== null ? .35 * b.v : 0)) * dt);
    const c = path.at(b.s); b.h += b.steer * .3 * Math.min(1, b.v / 3) * dt; b.h += turn(c.h - b.h) * Math.min(1, dt * .35) + turn(c.h - (b.bend ?? c.h)) * .75; b.bend = c.h; // the boat follows most of each bend by itself; the rest is yours to steer
    let x = b.x - Math.sin(b.h) * b.v * dt, z = b.z - Math.cos(b.h) * b.v * dt;
    for (const o of boats) if (o !== b && !o.gone) { const dx = x - o.x, dz = z - o.z, al = -dx * Math.sin(o.h) - dz * Math.cos(o.h), side = dx * Math.cos(o.h) - dz * Math.sin(o.h); if (Math.abs(al) < 6.5 && Math.abs(side) < 4.8) { const k = Math.sign(side || 1) * (4.8 - Math.abs(side)) * Math.min(1, dt * 4); x += Math.cos(o.h) * k; z -= Math.sin(o.h) * k; b.v *= 1 - .5 * dt; if (said <= 0) say('Oars clashing!', 'bad'); } }
    let [s, off] = path.find(x, z, b.s); if (Math.abs(off) > 29 || !isWater(x - Math.sin(b.h) * 5, z - Math.cos(b.h) * 5)) { const w = path.at(s, off - Math.sign(off) * Math.min(1, 3 * dt)); x = w.x; z = w.z; b.v *= 1 - .7 * dt; b.h += turn(c.h - b.h) * Math.min(1, dt * 2); if (said <= 0) say('Steer back to your lane', 'bad'); }
    const s0 = b.s; b.x = x; b.z = z; b.s = s; if (b.time === null && s >= LEN) finish(T - (s - LEN) / Math.max(.5, (s - s0) / Math.max(dt, .001)));
  }
  function crew(b, dt) { const end = b.time !== null, over = LEN + 26 * (1 - Math.exp(-(T - (b.done || 0)) / 5)), s = end ? over : pace(b, T), p = path.at(Math.max(0, s), LANES[b.i]); b.v = dt > 0 ? Math.max(0, (s - b.s) / dt) : 0; Object.assign(b, { s, x: p.x, z: p.z, h: p.h }); const per = 2.1 - .045 * (b.V * b.V / 6); if (T > 0 && !end) b.p = ((T + b.w * .05) / per) % 1; else b.p = Math.min(1, b.p + dt / 2); if (!end && s >= LEN) { b.time = crewTime(b); b.done = T; } }
  function other(b, dt) { b.p = Math.min(1, b.p + dt / 1.85); const m = b.net; if (!m) return; if (b.gone) { b.v *= 1 - dt * .5; return; } const age = Math.min(1.2, (performance.now() - m.at) / 1000), x = m.x - Math.sin(m.h) * m.v * age, z = m.z - Math.cos(m.h) * m.v * age, k = Math.min(1, dt * 5); b.x += -Math.sin(m.h) * m.v * dt + (x - b.x) * k; b.z += -Math.cos(m.h) * m.v * dt + (z - b.z) * k; b.h += turn(m.h - b.h) * k; b.v = m.v; b.s = path.find(b.x, b.z, b.s)[0]; }

  function finish(t) { me.time = Math.max(1, t); if (real && net?.racing) net.end(me.time); say('Finished!', 'best', 3); onStamp('finish'); const w = saved(), rec = !w.best || me.time < w.best; me.rec = rec && !!w.best; if (rec) keep({ best: me.time }); setTimeout(() => { if (mode === 'race' && me?.time !== null && me) { mode = 'done'; $('race').hidden = true; results(); } }, 2600); }
  const order = () => boats.map(b => ({ b, t: b.time ?? (b.crew ? crewTime(b) : null) })).sort((a, c) => (a.t ?? (a.b.gone ? 1e9 : 1e6 - a.b.s)) - (c.t ?? (c.b.gone ? 1e9 : 1e6 - c.b.s)));
  function results() { const o = order(), at = o.findIndex(e => e.b.me) + 1; if (at === 1) onStamp('win'); sheet(at === 1 ? 'You won!' : `You came ${nth(at)}`, [...o.map((e, i) => [`${i + 1}  ${e.b.name}`, e.t !== null ? clock(e.t) : e.b.gone ? 'Left the race' : 'Still rowing', e.b.me]), me.rec ? 'That is a new personal best!' : `Personal best ${clock(saved().best || me.time)}`, best10 > 1 ? `Longest run of perfect strokes: ${best10}` : 'Watch the marker, and press as it reaches the green.'],
      [['Race again', () => real ? online(code) : solo(level)], ...(!real && at === 1 && level !== 'fast' ? [['Try a faster crew', () => solo(level === 'easy' ? 'steady' : 'fast')]] : []), ['Back to the dock', leave]]); }

  const look = new THREE.Vector3();
  function follow(k) { camH += turn(me.h - camH) * k; const tall = camera.aspect < 1, back = tall ? 15 : 9, up = tall ? 6.6 : 3.7, sx = -Math.sin(camH), cz = -Math.cos(camH); camera.position.set(me.x - sx * back, me.y + up, me.z - cz * back); camera.lookAt(look.set(me.x + sx * 9, me.y + .4, me.z + cz * 9)); wide += (Math.min(1, me.v / 7) * 5 + (me.tempo - 1) * 5 - wide) * k * .5; const f = (tall ? 74 : 56) + wide; if (Math.abs(camera.fov - f) > .05) { camera.fov = f; camera.updateProjectionMatrix(); } }
  let shown = '';
  function hud(dt) {
    said -= dt; const e = $('rowSay'); if (T < 0) { const c = T > -3 ? String(Math.ceil(-T)) : 'Get ready'; if (e.textContent !== c) { e.textContent = c; e.className = 'count'; } } else if (e.className === 'count') say('Row!', 'best', 1); else if (said <= 0 && e.textContent) e.textContent = '';
    const ahead = boats.filter(b => b !== me && !b.gone && (me.time !== null ? b.time !== null && b.time < me.time : b.time !== null || b.s > me.s)).length, live = boats.filter(b => !b.gone).length, text = `${nth(ahead + 1)} of ${live}|${Math.max(0, Math.ceil((LEN - me.s) / 5) * 5)} m to go|${clock(Math.max(0, me.time ?? T))}`; if (text !== shown) { shown = text; const [a, b, c] = text.split('|'); $('rowPlace').textContent = a; $('rowLeft').textContent = b; $('rowTime').textContent = c; }
    const r = me.rate, z = v => v * me.tempo / BAR * 100, w = 1 / Math.sqrt(me.tempo), bar = $('stroke'); bar.style.setProperty('--at', Math.min(100, me.n ? z(me.since) : z(r)) + '%'); bar.style.setProperty('--g0', z(r - GOOD * w) + '%'); bar.style.setProperty('--g1', z(2 * GOOD * w) + '%'); bar.style.setProperty('--b0', z(r - PERFECT * w) + '%'); bar.style.setProperty('--b1', z(2 * PERFECT * w) + '%');
  }
  function update(dt) {
    if (mode === 'lobby' && !group.visible || !me) return; if (real) T = (performance.now() - t0) / 1000 - 4; else T += dt; rings.time.value += dt;
    for (const b of boats) {
      if (b.gone && !b.net) b.model.group.visible = false; const p0 = b.p; if (b.me) mine(b, dt); else if (b.crew) crew(b, dt); else other(b, dt);
      b.y += (heightAt(b.x, b.z) - b.y) * Math.min(1, dt * 3); const g = b.model.group; b.model.pose(b.p); g.position.set(b.x, b.y + .07 + .02 * Math.sin(rings.time.value * 1.7 + b.i), b.z); g.rotation.set(b.p < DRIVE && b.v > .5 ? .012 : -.006, b.h, (b.steer || 0) * .06 + .012 * Math.sin(rings.time.value * 1.3 + b.i * 2)); g.updateMatrixWorld(true);
      const dips = b.n !== b.hits || (p0 > .9 && b.p < .2), lifts = p0 < DRIVE && b.p >= DRIVE, fx = -Math.sin(b.h), fz = -Math.cos(b.h); b.hits = b.n;
      if (dips || (b.v > .3 && lifts)) for (const t of b.model.tips) { const q = t.clone().applyMatrix4(g.matrixWorld), hard = b.me ? .75 + .5 * (b.q ?? 1) : .8; rings.add(q.x, b.y, q.z, 1.5, 2.6); spray.burst(q.x, b.y, q.z, -fx, -fz, (dips ? 34 : 16) * (b.me ? 1 : .5), dips ? hard : hard * .7); }
      if (b.v > 2.2 && Math.random() < dt * (b.me ? 34 : 10) * Math.min(1.6, b.v / 5)) { const s = Math.random() < .5 ? -1 : 1; spray.bow(b.x + fx * 3.5 - fz * s * .16, b.y, b.z + fz * 3.5 + fx * s * .16, fx, fz, -fz * s, fx * s, b.v); } // spray off the bow
      b.wake += b.v * dt; if (b.wake > 2.6) { b.wake = 0; const c = Math.sin(b.h), d = Math.cos(b.h); rings.add(b.x + c * 4.1, b.y, b.z + d * 4.1, .9, 2.2); }
    }
    follow(Math.min(1, dt * 4)); player.pos.set(me.x, me.y, me.z); player.state.yaw = me.h; player.state.camYaw = camH; U.uMan.value.set(1e6, 0, 1e6); if (mode === 'race') hud(dt);
    if (real && net?.racing && performance.now() - sendAt > 100) { sendAt = performance.now(); net.state({ x: me.x, z: me.z, h: me.h, v: me.v, n: me.n }); }
  }
  return { group, solo, online, invite, leave, stroke, path, update, get on() { return mode !== 'off'; }, get riding() { return group.visible; }, get mode() { return mode; }, get boats() { return boats; }, get T() { return T; }, get me() { return me; }, get rush() { return me ? Math.min(1, me.v / 5) * (1.1 + (me.tempo - 1) * .6) : 0; }, keys }; // rush: how hard the motion blur pulls
}
