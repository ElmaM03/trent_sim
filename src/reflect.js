// reflect.js: true planar mirrors. The scene is drawn again from below the river, and from behind the nearest big pane of
// glass, into small pictures the water and window shaders read. One mirror is redrawn per frame, in turn, and each keeps
// the camera it was drawn with, so a picture one frame old still lines up.
import * as THREE from 'three';
import { U } from './look.js';
import { PANES, Kit } from './landmarks/kit.js';

export function createMirrors({ renderer, scene, field, ground, heightAt, trees, small }) {
  const black = new THREE.DataTexture(new Uint8Array([120, 150, 170, 255]), 1, 1); black.needsUpdate = true;
  const make = () => new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType }), cam = new THREE.PerspectiveCamera();
  const water = { rt: make(), tex: U.uMir, m: U.uMirM, p: U.uMirP, n: new THREE.Vector3(0, 1, 0), d: 0, on: false }, glass = { rt: make(), tex: U.uMir2, m: U.uMir2M, p: U.uMir2P, n: new THREE.Vector3(), d: 0, on: false };
  const off = m => { m.tex.value = black; m.p.value.set(0, 1, 0, 1e6); }; off(water); off(glass);
  const wet = []; for (let x = field.x0 + 6; x < field.x0 + field.W; x += 12) for (let z = field.z0 + 6; z < field.z0 + field.D; z += 12) if (ground.isWater(x, z)) wet.push([x, z, heightAt(x, z)]);
  const walls = new Map(); // panes in one plane count as one wall of glass
  for (const { a, b, y0, y1, push } of PANES) { const n = Kit.out(a, b), L = Math.hypot(b[0] - a[0], b[1] - a[1]), d = a[0] * n[0] + a[1] * n[2] + push, x = (a[0] + b[0]) / 2, z = (a[1] + b[1]) / 2;
    if (L * (y1 - y0) < 2) continue; const k = `${Math.round(n[0] * 40)},${Math.round(n[2] * 40)},${Math.round(d * 5)},${Math.round(x / 40)},${Math.round(z / 40)}`; if (!walls.has(k)) walls.set(k, { n, d, panes: [] }); walls.get(k).panes.push([x, (y0 + y1) / 2, z, L * (y1 - y0)]); }
  const f = new THREE.Vector3(), P = new THREE.Vector3(), V = new THREE.Vector3(), T = new THREE.Vector3(), R = new THREE.Matrix4(), plane = new THREE.Plane(), clip = new THREE.Vector4(), q = new THREE.Vector4(), view = new THREE.Vector3(), size = new THREE.Vector2();
  const seen = new THREE.Frustum(), pm = new THREE.Matrix4(), spot = new THREE.Sphere(); let n = 0;
  function choose(c) {
    seen.setFromProjectionMatrix(pm.multiplyMatrices(c.projectionMatrix, c.matrixWorldInverse.copy(c.matrixWorld).invert())); const shows = (x, y, z, r) => { spot.center.set(x, y, z); spot.radius = r; return seen.intersectsSphere(spot); }; let any = false; // a mirror nobody can see is not drawn; the margins allow for turning quickly
    let best = 170, y = 0; for (const w of wet) { const dx = w[0] - c.position.x, dz = w[1] - c.position.z, d = Math.hypot(dx, dz) * (dx * f.x + dz * f.z < -10 ? 3 : 1); if (d < best) { best = d; y = w[2]; } if (!any && d < 700 && shows(w[0], w[2], w[1], 22)) any = true; }
    water.on = any && best < 170 && c.position.y > y + .3; water.d = y; if (!water.on) off(water);
    glass.on = false; if (small) return; let top = 0;
    for (const w of walls.values()) { const front = c.position.x * w.n[0] + c.position.z * w.n[2] - w.d; if (front < .3 || front > 45) continue; let s = 0;
      for (const [x, py, z, area] of w.panes) { const dx = x - c.position.x, dy = py - c.position.y, dz = z - c.position.z, d2 = dx * dx + dy * dy + dz * dz; if (d2 < 2000 && dx * f.x + dz * f.z > -1 && shows(x, py, z, Math.sqrt(area) + 4)) s += area * front / Math.sqrt(d2) / (d2 + 12); }
      if (s > top) { top = s; glass.n.set(...w.n); glass.next = w.d; } }
    if (top > .05) { glass.on = true; glass.d = glass.next; } else off(glass);
  }
  function draw(m, c, hide, scale) {
    P.copy(m.n).multiplyScalar(m.d); view.subVectors(P, c.position); if (view.dot(m.n) > 0) return off(m); view.reflect(m.n).negate().add(P);
    R.extractRotation(c.matrixWorld); T.set(0, 0, -1).applyMatrix4(R).add(c.position); V.subVectors(P, T).reflect(m.n).negate().add(P);
    cam.position.copy(view); cam.up.set(0, 1, 0).applyMatrix4(R).reflect(m.n); cam.lookAt(V); cam.near = c.near; cam.far = c.far; cam.updateMatrixWorld(); cam.projectionMatrix.copy(c.projectionMatrix);
    const M = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .5, 0, 0, 0, 1).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse);
    plane.setFromNormalAndCoplanarPoint(m.n, P).applyMatrix4(cam.matrixWorldInverse); clip.set(plane.normal.x, plane.normal.y, plane.normal.z, plane.constant); // cut away everything behind the mirror
    const e = cam.projectionMatrix.elements; q.set((Math.sign(clip.x) + e[8]) / e[0], (Math.sign(clip.y) + e[9]) / e[5], -1, (1 + e[10]) / e[14]); clip.multiplyScalar(2 / clip.dot(q)); e[2] = clip.x; e[6] = clip.y; e[10] = clip.z + 1 - .003; e[14] = clip.w; cam.projectionMatrixInverse.copy(cam.projectionMatrix).invert();
    renderer.getDrawingBufferSize(size); const w = Math.max(8, Math.round(size.x * scale)), h = Math.max(8, Math.round(size.y * scale)); if (m.rt.width !== w || m.rt.height !== h) m.rt.setSize(w, h);
    const keep = [water, glass].map(o => [o.tex.value, o.p.value.clone()]), was = hide.map(o => o.visible), soft = U.uSoft.value, rich = U.uRich.value; U.uRich.value = 0; off(water); off(glass); hide.forEach(o => { o.visible = false; }); trees.casting(true); U.uSoft.value = 0;
    renderer.setRenderTarget(m.rt); renderer.clear(); renderer.render(scene, cam); renderer.setRenderTarget(null);
    trees.casting(false); U.uSoft.value = soft; U.uRich.value = rich; hide.forEach((o, i) => { o.visible = was[i]; }); [water, glass].forEach((o, i) => { o.tex.value = keep[i][0]; o.p.value.copy(keep[i][1]); });
    m.tex.value = m.rt.texture; m.m.value.copy(M); m.p.value.set(m.n.x, m.n.y, m.n.z, m.d);
  }
  return { water, glass, enabled: true, update(c, hide) {
    if (!this.enabled) { off(water); off(glass); return; }
    c.updateMatrixWorld(); c.getWorldDirection(f); if (n++ % 5 === 0) choose(c);
    const m = water.on && glass.on ? (n % 2 ? water : glass) : water.on ? water : glass.on ? glass : null; if (!m || (n >> 1) % 2 && !(water.on && glass.on) || (small && n % 2)) return;
    draw(m, c, hide, small ? .25 : m === glass ? .5 : .4);
  } };
}
