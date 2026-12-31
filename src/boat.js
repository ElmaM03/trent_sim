// boat.js: a single racing shell with its rower and oars, and the rings the blades leave on the water.
// The boat points to -z like the walker. A rower sits facing the stern, so you see their face from behind the boat.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { paint, solidMaterial, U } from './look.js';

let mat = null; export const boatMaterial = () => mat ||= solidMaterial({ HERO: 1 });
export const part = (g, c, skin = 0) => { g = g.index ? g.toNonIndexed() : g; g.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(g.attributes.position.count).fill(skin), 1)); return paint(g, c).deleteAttribute('uv'); };
const Y = new THREE.Vector3(0, 1, 0), V = (x, y, z) => new THREE.Vector3(x, y, z), d = V();
export const DRIVE = .38; // the part of a stroke spent pulling
const FOOT = V(0, .3, .32), THIGH = .43, SHIN = .43, UPPER = .29, FORE = .31, LOCK = .82, INB = .85, OUT = 1.95;

function hull(col, trim) {
  const L = 4.1, n = 26, v = [], c = [], A = new THREE.Color(col), B = new THREE.Color(trim), at = i => { const t = i / n * 2 - 1, w = .29 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(t), 2.3)), .7) + .012, h = .19 + .05 * t * t; return [[-w, h, t * L], [-w * .85, 0, t * L], [0, -.12 * (1 - t * t), t * L], [w * .85, 0, t * L], [w, h, t * L], [0, h + .045, t * L]]; };
  const tri = (k, ...p) => p.forEach(q => { v.push(...q); c.push(k.r, k.g, k.b); });
  for (let i = 0; i < n; i++) { const p = at(i), q = at(i + 1); for (let j = 0; j < 6; j++) { const m = (j + 1) % 6, k = j > 3 ? B : A; tri(k, p[j], p[m], q[m]); tri(k, p[j], q[m], q[j]); } }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(v, 3)); g.computeVertexNormals();
  { const P = g.attributes.position.array, N = g.attributes.normal.array; for (let i = 0; i < P.length; i += 9) { const s = N[i] * (P[i] + P[i + 3] + P[i + 6]) + N[i + 1] * ((P[i + 1] + P[i + 4] + P[i + 7]) / 3 - .08) * 3; if (s < 0) for (let k = 0; k < 3; k++) { const a = P[i + 3 + k]; P[i + 3 + k] = P[i + 6 + k]; P[i + 6 + k] = a; } } g.computeVertexNormals(); }
  g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('aSkin', new THREE.BufferAttribute(new Float32Array(v.length / 3), 1)); return g;
}
const rod = (a, b, r, c) => { const l = a.distanceTo(b), g = new THREE.CylinderGeometry(r, r, l, 6).translate(0, l / 2, 0); g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(Y, d.copy(b).sub(a).normalize())); return part(g.translate(a.x, a.y, a.z), c); };
const limb = (r, l, c, skin, end) => mergeGeometries([part(new THREE.CapsuleGeometry(r, l - r * .6, 4, 10).translate(0, l / 2, 0), c, skin), ...(end ? [end] : [])]);

// look: { hull, trim, top, hat, skin, blade }
export function createBoat(look) {
  const group = new THREE.Group(), M = boatMaterial(), add = g => { const m = new THREE.Mesh(g, M); m.frustumCulled = false; group.add(m); return m; }, metal = '#8f9496', skin = look.skin || '#e3b08c', ball = (r, x, y, z, sy = 1) => new THREE.SphereGeometry(r, 14, 10).scale(1, sy, 1).translate(x, y, z);
  const rig = []; for (const s of [-1, 1]) { const o = V(s * LOCK, .42, 0); rig.push(rod(V(s * .24, .22, .3), o, .013, metal), rod(V(s * .24, .22, -.42), o, .013, metal), part(new THREE.BoxGeometry(.05, .08, .05).translate(o.x, o.y + .02, 0), '#3a3a3a')); }
  add(mergeGeometries([hull(look.hull, look.trim), ...rig, part(new THREE.BoxGeometry(.3, .1, .06).rotateX(.5).translate(0, .3, .4), '#3a3a3a'), part(ball(.045, 0, .27, -4.05), '#f3e8cf')]));
  const body = add(mergeGeometries([ // origin at the hips, facing +z
    part(new THREE.CylinderGeometry(.165, .19, .48, 14).scale(1, 1, .78).translate(0, .28, 0), look.top), part(ball(.17, 0, .52, 0, .6), look.top), part(ball(.19, 0, .02, 0, .6), '#33414f'), part(new THREE.CylinderGeometry(.055, .06, .12, 8).translate(0, .62, 0), skin, 1),
    part(ball(.15, 0, .78, 0, 1.1), skin, 1), part(ball(.157, 0, .785, -.022, 1.03), look.hair || '#4a3328'), part(new THREE.SphereGeometry(.17, 16, 8, 0, 6.2832, 0, 1.45).translate(0, .83, -.006), look.hat), part(new THREE.CylinderGeometry(.174, .172, .055, 16).translate(0, .84, -.006), '#efe6d2'), part(ball(.045, 0, 1.02, -.006), '#efe6d2'),
    part(ball(.019, .053, .785, .143), '#2b2420'), part(ball(.019, -.053, .785, .143), '#2b2420'), part(ball(.019, 0, .75, .156), skin, 1)]));
  const two = f => [-1, 1].map(s => add(f(s)));
  const thigh = two(() => limb(.078, THIGH, '#33414f', 0)), shin = two(() => limb(.058, SHIN, skin, 1, part(new THREE.BoxGeometry(.1, .1, .2).translate(0, SHIN, .03), '#efe6d2'))), upper = two(() => limb(.056, UPPER, look.top, 0)), fore = two(() => limb(.046, FORE, skin, 1, part(ball(.055, 0, FORE, 0), skin, 1)));
  const oars = [-1, 1].map(s => { const g = new THREE.CylinderGeometry(.021, .021, INB + OUT, 7).rotateZ(Math.PI / 2).translate((OUT - INB) / 2, 0, 0); return add(mergeGeometries([part(g, '#d9cdb4'), part(new THREE.BoxGeometry(.5, .2, .022).translate(OUT + .16, 0, 0), look.blade), part(new THREE.BoxGeometry(.09, .204, .026).translate(OUT + .36, 0, 0), '#f3e8cf'), part(new THREE.CylinderGeometry(.03, .03, .16, 7).rotateZ(Math.PI / 2).translate(-INB + .06, 0, 0), '#3a3a3a')])); });
  const seg = (m, a, b) => { m.position.copy(a); m.quaternion.setFromUnitVectors(Y, d.copy(b).sub(a).normalize()); };
  const mid = (a, b, la, lb, up) => { const ab = b.clone().sub(a), l = Math.min(ab.length(), la + lb - .002), k = (la * la - lb * lb + l * l) / (2 * l), h = Math.sqrt(Math.max(0, la * la - k * k)); ab.normalize(); const u = up.clone().addScaledVector(ab, -up.dot(ab)).normalize(); return a.clone().addScaledVector(ab, k).addScaledVector(u, h); };
  const ease = t => t * t * (3 - 2 * t), hip = V(), tips = [V(), V()];
  return { group, tips, pose(p) { // p: 0 blades go in, DRIVE they come out, 1 back at the start of a stroke
    const pull = p < DRIVE, x = pull ? ease(p / DRIVE) : 1 - ease(Math.min(1, (p - DRIVE) / (1 - DRIVE))), lift = pull ? Math.min(1, Math.min(p, DRIVE - p) / .04) : 0, lean = .44 - .8 * x; hip.set(0, .37, -.5 * x); body.position.copy(hip); body.rotation.x = lean;
    const a = (-48 + 78 * x) * Math.PI / 180;
    [-1, 1].forEach((s, i) => {
      const down = -.03 - .2 * lift, o = oars[i]; d.set(s * Math.cos(a), down, Math.sin(a)).normalize(); const h = V(s * LOCK, .44, 0).addScaledVector(d, -INB); tips[i].set(s * LOCK, .44, 0).addScaledVector(d, OUT + .2);
      o.position.set(s * LOCK, .44, 0); o.rotation.set(0, 0, 0); o.quaternion.setFromEuler(new THREE.Euler(0, 0, 0)); const q = new THREE.Quaternion().setFromUnitVectors(V(1, 0, 0), d); o.quaternion.copy(q); o.rotateX(pull ? 0 : 1.35 * Math.sin(Math.min(1, (p - DRIVE) / (1 - DRIVE)) * Math.PI));
      const sh = V(s * .19, .5, 0).applyAxisAngle(V(1, 0, 0), lean).add(hip), el = mid(sh, h, UPPER, FORE, V(s * .8, -.6, -.3)); seg(upper[i], sh, el); seg(fore[i], el, h);
      const hp = V(s * .09, .02, 0).add(hip), ft = V(s * .075, FOOT.y, FOOT.z), kn = mid(hp, ft, THIGH, SHIN, V(s * .12, 1, 0)); seg(thigh[i], hp, kn); seg(shin[i], kn, ft);
    });
  }, dispose() { group.traverse(o => o.geometry?.dispose()); } };
}

// Rings: one flat square per splash, all in a single draw
export function createRings(max = 90) {
  const g = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1).rotateX(-Math.PI / 2); g.index = q.index; g.setAttribute('position', q.attributes.position); g.setAttribute('uv', q.attributes.uv);
  const a = new THREE.InstancedBufferAttribute(new Float32Array(max * 4), 4).setUsage(THREE.DynamicDrawUsage), b = new THREE.InstancedBufferAttribute(new Float32Array(max * 2), 2).setUsage(THREE.DynamicDrawUsage); for (let i = 0; i < max; i++) a.setW(i, -99); g.setAttribute('iA', a); g.setAttribute('iB', b); g.instanceCount = max;
  const time = { value: 0 }, m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, uniforms: { ...U, uT: time },
    vertexShader: `attribute vec4 iA; attribute vec2 iB; uniform float uT; varying vec2 vUv; varying float vA;  void main() { float t = (uT - iA.w) / iB.y; vUv = uv * 2.0 - 1.0; vA = t < 0.0 || t > 1.0 ? 0.0 : (1.0 - t) * (1.0 - t); vec3 p = position * iB.x * (0.35 + 1.3 * sqrt(max(t, 0.0))) + iA.xyz; gl_Position = vA <= 0.0 ? vec4(2.0) : projectionMatrix * viewMatrix * vec4(p, 1.0); }`,
    fragmentShader: `varying vec2 vUv; varying float vA; void main() { float r = length(vUv), k = smoothstep(0.45, 0.82, r) * (1.0 - smoothstep(0.82, 1.0, r)) + 0.45 * smoothstep(0.2, 0.45, r) * (1.0 - smoothstep(0.45, 0.62, r)) + 0.5 * (1.0 - smoothstep(0.0, 0.5, r)) * vA; gl_FragColor = vec4(vec3(0.86, 0.93, 0.95), k * vA * 0.38); }` });
  const mesh = new THREE.Mesh(g, m); mesh.frustumCulled = false; mesh.renderOrder = 5; let n = 0;
  return { mesh, time, add(x, y, z, size, life) { a.setXYZW(n, x, y + .03, z, time.value); b.setXY(n, size, life); a.needsUpdate = b.needsUpdate = true; n = (n + 1) % max; } };
}
