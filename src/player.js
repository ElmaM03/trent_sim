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
  const st = { yaw: 0, camYaw: 0, camPitch: -0.18, vy: 0, ground: true, phase: 0, camDist: DIST, sprint: false };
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
  const jump = () => { if (st.ground && !st.paused) { st.vy = 5; st.ground = false; } };
  document.getElementById('jump').addEventListener('pointerdown', e => { e.preventDefault(); jump(); });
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
    for (const [x, z, r] of trunks.at(pos.x, pos.z)) { const dx = pos.x - x, dz = pos.z - z, d = Math.hypot(dx, dz), m = r + R; if (d < m && d > 1e-4) { pos.x = x + dx / d * m; pos.z = z + dz / d * m; } }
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

  const fwd = new THREE.Vector3(), right = new THREE.Vector3(), move = new THREE.Vector3();
  function update(dt) {
    dt = Math.min(dt, 0.05);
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
    const g = surface(pos.x, pos.z, pos.y);
    st.vy -= 14 * dt; pos.y += st.vy * dt;
    if (pos.y <= g) { pos.y = g; st.vy = 0; st.ground = true; }
    else if (st.ground && pos.y - g < 0.4 && st.vy <= 0) pos.y = g; // stick to downhill slopes

    // step phase by distance: one full cycle per two strides
    const moved = Math.hypot(pos.x - x0, pos.z - z0); st.moving = moved > dt * 3;
    st.phase = (st.phase + moved / (STRIDE * (st.sprint ? 1.6 : 1) * 2)) % 1;
    rig.position.copy(pos);
    rig.rotation.y = st.yaw;
    hero.pose(st.phase, dt > 0 ? Math.min(1, moved / dt / WALK) : 0, st.sprint, !st.ground, dt); U.uMan.value.copy(pos);

    // camera: orbit the pivot, pull in when blocked
    const pivot = new THREE.Vector3(pos.x, pos.y + EYE, pos.z);
    const dir = new THREE.Vector3(Math.sin(st.camYaw) * Math.cos(st.camPitch), -Math.sin(st.camPitch), Math.cos(st.camYaw) * Math.cos(st.camPitch));
    const want = DIST * (st.sprint ? 1.12 : 1);
    let free = want;
    for (let t = 0.3; t <= want; t += 0.25) { const p = pivot.clone().addScaledVector(dir, t); if (solid(p.x, p.y, p.z)) { free = Math.max(0.3, t - 0.3); break; } }
    st.camDist = free < st.camDist ? free : st.camDist + (free - st.camDist) * Math.min(1, dt * 3);
    camera.position.copy(pivot).addScaledVector(dir, st.camDist);
    rig.visible = st.camDist > 1.2; // pressed against a wall: don't fill the screen with the back of the character
    camera.lookAt(pivot);
    const fov = (camera.aspect < 1 ? 75 : 55) + (st.sprint && moved > 0 ? 4 : 0);
    if (Math.abs(camera.fov - fov) > 0.05) { camera.fov += (fov - camera.fov) * Math.min(1, dt * 6); camera.updateProjectionMatrix(); }
  }

  return {
    rig, pos, state: st, update, people, surface, stick, wear: hero.wear, crown: hero.crown,
    clear(x, z, y) { // could someone stand here with their feet at y?
      if (wet(x, z, y) || under(x, z, surface(x, z, y))) return false;
      for (const [a, b, r] of trunks.at(x, z)) if (Math.hypot(x - a, z - b) < r + .25) return false;
      for (const b of buildings.grid.at(x, z)) if (!(y > b.top - .2 || y + 1.8 < b.base - 2) && inside(b.rings, x, z)) return false;
      return true;
    },
    pause(on) { st.paused = on; keys.clear(); if (on) { stick.id = eye.id = null; stick.x = stick.y = 0; ring.style.display = 'none'; } }, // title screen or map open
    go(x, z) { pos.set(x, surface(x, z, Infinity), z); st.vy = 0; },
    face(x, z) { st.yaw = Math.atan2(-(x - pos.x), -(z - pos.z)); st.camYaw = st.yaw + .62; st.camPitch = -.1; rig.rotation.y = st.yaw; }, // turn to someone, with the camera over your shoulder
    look(yaw, pitch = st.camPitch) { st.camYaw = yaw; st.camPitch = pitch; },
  };
}
