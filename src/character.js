// character.js: the walker: a student in a cozy sweater, scarf, toque and backpack. Limbs swing with distance walked.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial } from './look.js';
const C = { skin: '#e3b08c', sweater: '#d9a441', scarf: '#2f6b4a', jeans: '#3f556f', boot: '#6b4630', toque: '#2f6b4a', band: '#efe6d2', pack: '#8c5637', hair: '#4a3328' };

export function createCharacter() {
  const mat = solidMaterial({ HERO: 1 }), rig = new THREE.Group();
  const P = (g, c) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(c === C.skin ? 1 : 0), 1)); return paint(g, c).deleteAttribute('uv'); };
  const mesh = parts => new THREE.Mesh(mergeGeometries(parts), mat);
  const cap = (r, h, x, y, z) => new THREE.CapsuleGeometry(r, h, 5, 14).translate(x, y, z), ball = (r, x, y, z, sy = 1) => new THREE.SphereGeometry(r, 18, 14).scale(1, sy, 1).translate(x, y, z);
  // faces -z
  const body = mesh([
    P(new THREE.CylinderGeometry(.165, .215, .5, 16).scale(1, 1, .78).translate(0, 1.07, 0), C.sweater), P(ball(.17, 0, 1.31, 0, .6), C.sweater), P(new THREE.CylinderGeometry(.218, .205, .07, 16).scale(1, 1, .78).translate(0, .83, 0), '#c08f35'),
    P(new THREE.TorusGeometry(.105, .055, 8, 16).rotateX(Math.PI / 2).translate(0, 1.4, 0), C.scarf), P(new THREE.BoxGeometry(.1, .34, .04).rotateX(-.06).translate(.08, 1.2, -.17), C.scarf),
    P(ball(.155, 0, 1.58, 0, 1.08), C.skin), P(ball(.162, 0, 1.585, .022, 1.02), C.hair), P(new THREE.SphereGeometry(.176, 18, 10, 0, 6.2832, 0, 1.45).translate(0, 1.63, .008), C.toque),
    P(new THREE.CylinderGeometry(.18, .178, .062, 18).translate(0, 1.642, .008), C.band), P(ball(.05, 0, 1.83, .008), C.band),
    P(ball(.02, .055, 1.585, -.148), '#2b2420'), P(ball(.02, -.055, 1.585, -.148), '#2b2420'), P(ball(.02, 0, 1.55, -.162), C.skin),
    P(new THREE.CapsuleGeometry(.14, .2, 4, 12).scale(1.05, 1, .75).translate(0, 1.12, .22), C.pack), P(new THREE.BoxGeometry(.2, .13, .06).translate(0, 1.04, .33), '#a3683f'),
  ]);
  const leg = x => { const m = mesh([P(cap(.082, .5, 0, -.33, 0), C.jeans), P(new THREE.BoxGeometry(.135, .13, .27).translate(0, -.73, -.045), C.boot)]); m.position.set(x, .8, 0); return m; };
  const arm = x => { const m = mesh([P(cap(.062, .4, 0, -.24, 0), C.sweater), P(ball(.062, 0, -.53, 0), C.skin)]); m.position.set(x, 1.33, 0); m.rotation.z = x * .55; return m; };
  const legs = [leg(-.1), leg(.1)], arms = [arm(-.215), arm(.215)]; rig.add(body, ...legs, ...arms);
  let amp = 0, air = 0, t = 0;
  // give the scarf and toque another colour
  const cols = body.geometry.attributes.color, from = new THREE.Color(C.toque), marks = []; for (let i = 0; i < cols.count; i++) if (Math.abs(cols.getX(i) - from.r) + Math.abs(cols.getY(i) - from.g) + Math.abs(cols.getZ(i) - from.b) < 1e-3) marks.push(i);
  return { rig, crown(mesh) { if (!body.children.length) body.add(mesh); }, wear(hex) { const c = new THREE.Color(hex); for (const i of marks) cols.setXYZ(i, c.r, c.g, c.b); cols.needsUpdate = true; }, pose(phase, speed, run, up, dt, punch = 0, fly = 0) {
    t += dt; amp += (speed * (run ? .95 : .55) - amp) * Math.min(1, dt * 10); air += ((up ? 1 : 0) - air) * Math.min(1, dt * 14);
    const s = Math.sin(phase * Math.PI * 2) * amp, breathe = Math.sin(t * 1.8) * .006 * (1 - Math.min(1, amp * 2));
    legs.forEach((l, i) => { l.rotation.x = (i ? s : -s) * (1 - air) + air * (i ? .7 : -.35); }); arms.forEach((a, i) => { a.rotation.x = (i ? -s : s) * .9 * (1 - air) - air * .9; });
    const bob = -Math.abs(s) * .07 * (1 - air); body.position.y = bob + breathe; body.rotation.x = -amp * (run ? .14 : .05); legs.forEach(l => { l.position.y = .8 + bob; }); arms.forEach(a => { a.position.y = 1.33 + bob + breathe; });
    if (punch > 0) arms[1].rotation.x += (1.6 - arms[1].rotation.x) * punch; arms[1].position.z = -.12 * punch; // a straight right
    if (fly > 0) { const to = (o, v) => { o.rotation.x += (v - o.rotation.x) * fly; }; to(arms[1], 3.0); to(arms[0], -.25); to(legs[0], -.16); to(legs[1], .04); to(body, 0); }
  } };
}
