// player.js: a simple character and a third-person camera.
//
// - WASD / arrows to walk (relative to where the camera looks), Shift to sprint, Space to jump. Click the canvas for
//   pointer lock, then the mouse turns the camera.
// - Collision is 2D against building footprints (cheap, exact enough), plus terrain height from heightAt(), so the
//   player walks on the same surface the GPU draws.
// - The step phase advances by distance walked, not by time, so the feet never slide whatever the speed.
// - The camera sits over the shoulder at ~4.5 m and pulls in when a building or the ground is in the way (a short
//   march along the view ray against the same footprints), snapping in fast and easing back out.
// Replace the capsule with your own character; keep the distance-driven phase.
import * as THREE from 'three';
import { inside, closest } from './geom.js';
import { createCharacter } from './character.js';
import { U } from './look.js';

const R = 0.35, WALK = 4.2, SPRINT = 9, STRIDE = 1.5, DIST = 4.5, EYE = 1.55;

export function createPlayer({ camera, dom, heightAt, deckAt, under = () => false, hem = () => {}, railed = () => false, isWater, trunks, field, buildings }) {
  const safe = { x: 1e9, z: 0 };
  // what you stand on at (x, z) if your feet are at y: a bridge deck when you are at or above it, else the ground
  const surface = (x, z, y) => { const g = heightAt(x, z), d = deckAt(x, z, y + 0.7); return Math.max(d, g); };
  const wet = (x, z, y) => isWater(x, z) && surface(x, z, y) <= heightAt(x, z) + 0.01; // a deck over the river is dry
  const pos = new THREE.Vector3(0, heightAt(0, 0), 0);
  const st = { yaw: 0, camYaw: 0, camPitch: -0.18, vy: 0, ground: true, phase: 0, camDist: DIST, sprint: false, held: false, stun: 0, punch: 0, lean: 0, fuel: 0, fly: null, aloft: false }; // held: waiting for a countdown; fuel: seconds of flight left
  const CRUISE = 16, BOOST = 34, shove = new THREE.Vector3(), aim = new THREE.Vector3(), goal = new THREE.Vector3(), hips = new THREE.Vector3(); let rise = false;
  const keys = new Set(), people = []; // people: students near you, kept up to date by crowd.js

  const hero = createCharacter(), rig = hero.rig;

  // ---- input
  addEventListener('keydown', e => { if (st.paused || e.metaKey || e.ctrlKey) return; keys.add(e.code); if (e.code === 'Space') { e.preventDefault(); jump(); } });
  addEventListener('keyup', e => keys.delete(e.code));
  addEventListener('blur', () => keys.clear());
  dom.addEventListener('click', e => { if (!st.paused && e.pointerType !== 'touch') dom.requestPointerLock?.()?.catch?.(() => {}); });
  addEventListener('mousemove', e => {
    if (document.pointerLockElement !== dom) return;
    st.camYaw -= e.movementX * 0.0025;
    st.camPitch = Math.min(0.9, Math.max(-1.2, st.camPitch - e.movementY * 0.0025));
  });

  // ---- touch: left half is a stick (push past the rim to run), right half looks around, a button jumps
  const stick = { id: null, x: 0, y: 0, ox: 0, oy: 0 }, eye = { id: null, x: 0, y: 0 }, ring = document.getElementById('stick');
  const jump = () => { if (st.paused || st.held || st.stun > 0 || st.fly) return;
    if (st.fuel > 0 && !st.grounded) { st.fly = { v: new THREE.Vector3(-Math.sin(st.yaw) * (st.moving ? 7 : 0), 13, -Math.cos(st.yaw) * (st.moving ? 7 : 0)), t: 0, tilt: 0, bank: 0, home: null, look: 0 }; st.ground = false; st.aloft = true; return; } // grounded: no flying during a race
    if (st.ground) { st.vy = 5; st.ground = false; } };
  document.getElementById('jump').addEventListener('pointerdown', e => { e.preventDefault(); rise = true; jump(); }); for (const k of ['pointerup', 'pointercancel', 'pointerleave']) document.getElementById('jump').addEventListener(k, () => { rise = false; });
  dom.addEventListener('pointerdown', e => {
    if (e.pointerType === 'mouse') return;
    try { dom.setPointerCapture(e.pointerId); } catch { /* pointer already gone */ }
    if (e.clientX < innerWidth / 2 && stick.id === null) { Object.assign(stick, { id: e.pointerId, x: 0, y: 0, ox: e.clientX, oy: e.clientY }); ring.style.cssText = `display:block;left:${e.clientX}px;top:${e.clientY}px`; }
    else if (eye.id === null) Object.assign(eye, { id: e.pointerId, x: e.clientX, y: e.clientY });
  });
  dom.addEventListener('pointermove', e => {
    if (e.pointerId === stick.id) {
      stick.x = (e.clientX - stick.ox) / 50; stick.y = (e.clientY - stick.oy) / 50; const L = Math.max(1, Math.hypot(stick.x, stick.y));
      ring.firstElementChild.style.transform = `translate(${stick.x / L * 31}px, ${stick.y / L * 31}px)`;
    } else if (e.pointerId === eye.id) {
      st.camYaw -= (e.clientX - eye.x) * 0.006; st.camPitch = Math.min(0.9, Math.max(-1.2, st.camPitch - (e.clientY - eye.y) * 0.005)); eye.x = e.clientX; eye.y = e.clientY;
    }
  });
  const lift = e => { if (e.pointerId === stick.id) { stick.id = null; stick.x = stick.y = 0; ring.style.display = 'none'; ring.firstElementChild.style.transform = ''; } if (e.pointerId === eye.id) eye.id = null; };
  dom.addEventListener('pointerup', lift); dom.addEventListener('pointercancel', lift);

  // ---- collision: push the circle out of nearby footprint edges (only below the roof)
  const near = (x, z) => { const s = new Set(); for (const [a, b] of [[R, R], [-R, R], [R, -R], [-R, -R]]) for (const r of buildings.grid.at(x + a, z + b)) s.add(r); return s; };
  function collide() {
    for (const p of people) { const dx = pos.x - p.x, dz = pos.z - p.z, d = Math.hypot(dx, dz), m = .62; if (d < m && d > 1e-4 && Math.abs(pos.y - p.y) < 1.7) { pos.x = p.x + dx / d * m; pos.z = p.z + dz / d * m; } }
    if (!st.fly || pos.y < heightAt(pos.x, pos.z) + 7) for (const [x, z, r] of trunks.at(pos.x, pos.z)) { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), m = r + R; if (d < m && d > 1e-4) { pos.x = x + dx / d * m; pos.z = z + dz / d * m; } }
    for (const b of near(pos.x, pos.z)) {
      if (pos.y > b.top - 0.2 || pos.y + 1.8 < b.base - 2) continue;
      let best = null;
      for (const r of b.rings) for (let i = 0; i < r.length; i++) {
        const c = closest(pos.x, pos.z, ...r[i], ...r[(i + 1) % r.length]);
        if (!best || c[2] < best[2]) best = c;
      }
      if (!best) continue;
      const d = Math.sqrt(best[2]), into = inside(b.rings, pos.x, pos.z);
      if (!into && d >= R) continue;
      const nx = (pos.x - best[0]) / (d || 1), nz = (pos.z - best[1]) / (d || 1), s = into ? -1 : 1; // inside: out past the nearest edge
      pos.x = best[0] + nx * s * R; pos.z = best[1] + nz * s * R;
    }
    hem(pos); // last, so nobody can shove you into the bridge's sides
  }
  const solid = (x, y, z) => y < heightAt(x, z) + 0.25 || railed(x, y, z, pos) || [...buildings.grid.at(x, z)].some(b => y < b.top + 0.7 && y > b.base - 3 && inside(b.rings, x, z));

  // ---- flying: you go where you look. Speed builds and fades smoothly, and turns bank.
  const roof = (x, z, y) => { let h = -Infinity; for (const b of buildings.grid.at(x, z)) if (b.top <= y + .6 && b.top > h && inside(b.rings, x, z)) h = b.top; return h; };
  const floor = (x, z, y) => Math.max(surface(x, z, y), roof(x, z, y));
  const landing = (x, z, y) => roof(x, z, y) > surface(x, z, y) || (!wet(x, z, y) && api.clear(x, z, surface(x, z, y)));
  function soar(dt) {
    const f = st.fly, x0 = pos.x, y0 = pos.y, z0 = pos.z, spent = st.fuel <= 0, p = st.camPitch > 0 ? st.camPitch : Math.min(0, st.camPitch + .28), c = Math.cos(p); f.t += dt; st.fuel = Math.max(0, st.fuel - dt); // looking slightly down is the normal view, so that counts as level
    aim.set(-Math.sin(st.camYaw) * c, Math.sin(p), -Math.cos(st.camYaw) * c); right.set(Math.cos(st.camYaw), 0, -Math.sin(st.camYaw)); goal.set(0, 0, 0);
    const on = (...k) => k.some(q => keys.has(q)); if (on('KeyW', 'ArrowUp')) goal.add(aim); if (on('KeyS', 'ArrowDown')) goal.sub(aim); if (on('KeyD', 'ArrowRight')) goal.add(right); if (on('KeyA', 'ArrowLeft')) goal.sub(right);
    let fast = on('ShiftLeft', 'ShiftRight'), pace = 1; if (stick.id !== null) { const L = Math.hypot(stick.x, stick.y); if (L > .15) { goal.addScaledVector(right, stick.x).addScaledVector(aim, -stick.y); pace = Math.min(1, L); fast = L > 1.25; } }
    const steer = goal.lengthSq() > .01; if (steer) goal.normalize().multiplyScalar((fast ? BOOST : CRUISE) * pace * (1 + .3 * Math.max(0, -aim.y)));
    if (on('Space') || rise) goal.y += 12; if (on('KeyC', 'KeyQ')) goal.y -= 14;
    if (spent) { goal.multiplyScalar(.5); goal.y = -7; if (landing(pos.x, pos.z, pos.y)) f.home = null; else { f.look -= dt; if (f.look <= 0) { f.look = .4; f.home = null; for (let r = 6; r < 130 && !f.home; r += 6) for (let a = 0; a < 6.28; a += .5) { const x = pos.x + Math.cos(a) * r, z = pos.z + Math.sin(a) * r; if (landing(x, z, pos.y)) { f.home = [x, z]; break; } } } if (f.home) { const dx = f.home[0] - pos.x, dz = f.home[1] - pos.z, d = Math.hypot(dx, dz) || 1; goal.set(dx / d * 13, pos.y - floor(pos.x, pos.z, pos.y) > 4 ? -4 : 1.5, dz / d * 13); } } } // out of time: glide down, and find dry land by yourself
    f.v.lerp(goal, 1 - Math.exp(-dt * (steer || spent ? 3 : 2.2))); if (!steer && !spent) f.v.y += Math.sin(f.t * 2.2) * .35 * dt * 2;
    const n = Math.max(1, Math.ceil(f.v.length() * dt / .45)), h = dt / n;
    for (let i = 0; i < n; i++) { const ax = pos.x, ay = pos.y, az = pos.z, tucked = under(ax, az, ay); pos.addScaledVector(f.v, h); const bx = pos.x, bz = pos.z; collide(); if (Math.hypot(pos.x - bx, pos.z - bz) > .01) { f.v.x = (pos.x - ax) / h * .98; f.v.z = (pos.z - az) / h * .98; const l = Math.hypot(f.v.x, f.v.z); if (l > BOOST) { f.v.x *= BOOST / l; f.v.z *= BOOST / l; } } // slide along walls
      if (!tucked && under(pos.x, pos.z, pos.y)) { pos.set(ax, ay, az); f.v.multiplyScalar(.4); break; } }
    pos.x = Math.min(field.x0 + field.W - 3, Math.max(field.x0 + 3, pos.x)); pos.z = Math.min(field.z0 + field.D - 3, Math.max(field.z0 + 3, pos.z)); const top = heightAt(pos.x, pos.z) + 110; if (pos.y > top) { pos.y = top; f.v.y = Math.min(0, f.v.y); }
    const g = floor(pos.x, pos.z, Math.max(y0, pos.y)), dry = landing(pos.x, pos.z, Math.max(y0, pos.y)), low = g + (dry ? 0 : .7); // over water you skim along the surface
    if (pos.y <= low) { pos.y = low; if (dry && f.t > .5 && f.v.y < 1) { st.fly = null; st.ground = true; st.vy = 0; f.v.y = 0; shove.set(f.v.x * .25, 0, f.v.z * .25); } else f.v.y = Math.max(0, f.v.y); }
    const flat = Math.hypot(f.v.x, f.v.z), want = flat > 1.5 ? Math.atan2(-f.v.x, -f.v.z) : st.camYaw, turn = Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw)), k = Math.min(1, dt * 7); st.yaw += turn * k; st.moving = flat > 1; st.sprint = fast && steer; st.speed = f.v.length();
    f.bank += (Math.max(-.75, Math.min(.75, turn * 1.6)) * Math.min(1, flat / 12) - f.bank) * Math.min(1, dt * 5); f.tilt += (Math.min(1, flat / 13) - f.tilt) * Math.min(1, dt * 5);
    hero.pose(0, 0, false, false, dt, 0, Math.min(1, .35 + f.tilt)); const slope = Math.atan2(f.v.y, Math.max(4, flat)); rig.rotation.set(-1.3 * f.tilt + slope * .8 * f.tilt, st.yaw, f.bank, 'YXZ'); hips.set(0, .95, 0).applyEuler(rig.rotation); rig.position.set(pos.x - hips.x, pos.y + .95 - hips.y, pos.z - hips.z); if (!st.fly) { rig.rotation.set(0, st.yaw, 0, 'YXZ'); rig.position.copy(pos); }
    U.uMan.value.copy(pos); view(dt, flat);
  }

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  function update(dt) {
    dt = Math.min(dt, 0.05); st.stun = Math.max(0, st.stun - dt); st.punch = Math.max(0, st.punch - dt * 3.6); st.lean += ((st.stun > 0 ? st.sway : 0) - st.lean) * Math.min(1, dt * (st.stun > 0 ? 22 : 9)); if (st.fly) return soar(dt);
    fwd.set(-Math.sin(st.camYaw), 0, -Math.cos(st.camYaw)); right.set(-fwd.z, 0, fwd.x);
    move.set(0, 0, 0);
    if (keys.has('KeyW') || keys.has('ArrowUp')) move.add(fwd);
    if (keys.has('KeyS') || keys.has('ArrowDown')) move.sub(fwd);
    if (keys.has('KeyD') || keys.has('ArrowRight')) move.add(right);
    if (keys.has('KeyA') || keys.has('ArrowLeft')) move.sub(right);
    st.sprint = keys.has('ShiftLeft') || keys.has('ShiftRight');
    const x0 = pos.x, z0 = pos.z, onDeck = st.ground && pos.y > heightAt(x0, z0) + 0.8;
    let pace = 1;
    if (stick.id !== null) { const L = Math.hypot(stick.x, stick.y); if (L > 0.15) { move.addScaledVector(right, stick.x).addScaledVector(fwd, -stick.y); pace = Math.min(1, L); st.sprint = L > 1.25; } }
    if (st.held || st.stun > 0) move.set(0, 0, 0);
    if (shove.lengthSq() > .01) { pos.addScaledVector(shove, dt); shove.multiplyScalar(Math.exp(-9 * dt)); }
    if (move.lengthSq() > 0) {
      move.normalize().multiplyScalar((st.sprint ? SPRINT : WALK) * pace * dt);
      pos.add(move);
      const want = Math.atan2(-move.x, -move.z); // turn toward where it walks
      st.yaw += Math.atan2(Math.sin(want - st.yaw), Math.cos(want - st.yaw)) * Math.min(1, dt * 12);
    }
    collide();
    pos.x = Math.min(field.x0 + field.W - 3, Math.max(field.x0 + 3, pos.x)); pos.z = Math.min(field.z0 + field.D - 3, Math.max(field.z0 + 3, pos.z));
    // the river and bridge railings stop you, but let you slide along them
    const bad = (x, z) => wet(x, z, pos.y) || under(x, z, surface(x, z, pos.y)) || (onDeck && surface(x, z, pos.y) < pos.y - 1.2);
    if (bad(pos.x, pos.z) && !bad(x0, z0)) { if (!bad(pos.x, z0)) pos.z = z0; else if (!bad(x0, pos.z)) pos.x = x0; else { pos.x = x0; pos.z = z0; } }
    // never stay inside a raised floor: go back to the last clear spot, unless you were put there (then you can walk out)
    if (!under(pos.x, pos.z, surface(pos.x, pos.z, pos.y))) { safe.x = pos.x; safe.z = pos.z; } else if (Math.hypot(safe.x - pos.x, safe.z - pos.z) < 1) { pos.x = safe.x; pos.z = safe.z; }
    let g = surface(pos.x, pos.z, pos.y); if (st.aloft) { const h = roof(pos.x, pos.z, pos.y); if (h > g) g = h; else if (st.ground && pos.y - g < .4) st.aloft = false; else if (pos.y - g > 1.2) st.ground = false; } // you may stand on a roof you flew to
    st.vy -= 14 * dt; pos.y += st.vy * dt;
    if (pos.y <= g) { pos.y = g; st.vy = 0; st.ground = true; }
    else if (st.ground && pos.y - g < 0.4 && st.vy <= 0) pos.y = g; // stick to downhill slopes

    // step phase by distance: one full cycle per two strides
    const moved = Math.hypot(pos.x - x0, pos.z - z0); st.moving = moved > dt * 3;
    st.phase = (st.phase + moved / (STRIDE * (st.sprint ? 1.6 : 1) * 2)) % 1;
    rig.position.copy(pos);
    rig.rotation.set(st.lean, st.yaw, 0, 'YXZ'); st.speed = dt > 0 ? moved / dt : 0;
    hero.pose(st.phase, dt > 0 ? Math.min(1, moved / dt / WALK) : 0, st.sprint, !st.ground, dt, Math.min(1, st.punch * 1.8)); U.uMan.value.copy(pos); view(dt, moved);
  }
  let tip = 0;
  function view(dt, moved) {
    // camera: orbit the pivot, pull in when blocked
    const pivot = new THREE.Vector3(pos.x, pos.y + EYE, pos.z);
    const dir = new THREE.Vector3(Math.sin(st.camYaw) * Math.cos(st.camPitch), -Math.sin(st.camPitch), Math.cos(st.camYaw) * Math.cos(st.camPitch));
    const f = st.fly, want = f ? 6.2 + Math.min(3, f.v.length() * .08) : DIST * (st.sprint ? 1.12 : 1); if (f) pivot.addScaledVector(f.v, -.035); // the camera trails a little behind
    let free = want;
    for (let t = 0.3; t <= want; t += 0.25) { const p = pivot.clone().addScaledVector(dir, t); if (solid(p.x, p.y, p.z)) { free = Math.max(0.3, t - 0.3); break; } }
    st.camDist = free < st.camDist ? free : st.camDist + (free - st.camDist) * Math.min(1, dt * 3);
    camera.position.copy(pivot).addScaledVector(dir, st.camDist);
    rig.visible = st.camDist > 1.2; // pressed against a wall: don't fill the screen with the back of the character
    camera.lookAt(pivot); tip += ((f ? f.bank * .22 : 0) - tip) * Math.min(1, dt * 5); if (Math.abs(tip) > .001) camera.rotateZ(tip); if (st.stun > 0) camera.rotateZ(Math.sin(st.stun * 60) * .02 * st.stun / .3);
    const fov = (camera.aspect < 1 ? 75 : 55) + (f ? Math.min(20, f.v.length() * .55) : st.sprint && moved > 0 ? 4 : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
  }

  const api = {
    rig, pos, state: st, update, people, surface, stick, wear: hero.wear, crown: hero.crown,
    clear(x, z, y) { // could someone stand here with their feet at y?
      if (wet(x, z, y) || under(x, z, surface(x, z, y))) return false;
      for (const [a, b, r] of trunks.at(x, z)) if (Math.hypot(x - a, z - b) < r + .25) return false;
      for (const b of buildings.grid.at(x, z)) if (!(y > b.top - .2 || y + 1.8 < b.base - 2) && inside(b.rings, x, z)) return false;
      return true;
    },
    knock(x, z, s = .3) { st.stun = s; st.sway = -Math.sin(st.yaw) * x - Math.cos(st.yaw) * z > 0 ? -.36 : .42; shove.set(x * 6, 0, z * 6); }, // hit: a short stun and a step back
    ground() { if (st.fly) { st.fly = null; pos.y = surface(pos.x, pos.z, pos.y); } st.vy = 0; shove.set(0, 0, 0); st.stun = 0; st.aloft = false; rig.rotation.set(0, st.yaw, 0, 'YXZ'); },
    pause(on) { rise = false; st.paused = on; keys.clear(); if (on) { stick.id = eye.id = null; stick.x = stick.y = 0; ring.style.display = 'none'; } }, // title screen or map open
    go(x, z) { api.ground(); pos.set(x, surface(x, z, Infinity), z); st.vy = 0; },
    face(x, z) { st.yaw = Math.atan2(-(x - pos.x), -(z - pos.z)); st.camYaw = st.yaw + .62; st.camPitch = -.1; rig.rotation.y = st.yaw; }, // turn to someone, with the camera over your shoulder
    look(yaw, pitch = st.camPitch) { st.camYaw = yaw; st.camPitch = pitch; },
  };
  return api;
}
