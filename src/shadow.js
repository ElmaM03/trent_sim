// shadow.js: one sun shadow map over the area in front of the camera. It is redrawn only when that area moves,
// in whole texels, so edges never crawl. The walker's own shadow is computed in the shader (look.js).
import * as THREE from 'three';
import { U } from './look.js';

export function createShadow(size, radius) {
  const target = new THREE.WebGLRenderTarget(size, size, { minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter, type: THREE.HalfFloatType, format: THREE.RedFormat }); // colour keeps 1 - depth, which look.js reads to see how far away the blocker is
  target.depthTexture = new THREE.DepthTexture(size, size, THREE.UnsignedIntType); target.depthTexture.compareFunction = THREE.LessEqualCompare;
  target.depthTexture.minFilter = target.depthTexture.magFilter = THREE.LinearFilter;
  const cam = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 1, 900), mat = new THREE.MeshDepthMaterial({ depthPacking: THREE.BasicDepthPacking, side: THREE.DoubleSide }), old = new THREE.Color();
  const sun = U.uSunDir.value, x = new THREE.Vector3(0, 1, 0).cross(sun).normalize(), y = sun.clone().cross(x), texel = 2 * radius / size, last = new THREE.Vector3(1e9, 0, 0);
  const f = new THREE.Vector3(), c = new THREE.Vector3(), bias = new THREE.Matrix4().set(.5, 0, 0, .5, 0, .5, 0, .5, 0, 0, .5, .4994, 0, 0, 0, 1);
  U.uShadow.value = target.depthTexture; U.uShadowD.value = target.texture; U.uShadowC.value.set(0, 0, radius * .96, texel);
  return { invalidate() { last.x = 1e9; }, update(renderer, scene, camera, hide, trees) {
    camera.getWorldDirection(f); f.y = 0; f.normalize(); c.copy(camera.position).addScaledVector(f, radius * .55);
    if (c.distanceTo(last) < radius * .09) return; last.copy(c);
    const a = Math.round(c.dot(x) / texel) * texel, b = Math.round(c.dot(y) / texel) * texel, d = c.dot(sun);
    c.set(0, 0, 0).addScaledVector(x, a).addScaledVector(y, b).addScaledVector(sun, d);
    cam.position.copy(c).addScaledVector(sun, 450); cam.up.set(0, 1, 0); cam.lookAt(c); cam.updateMatrixWorld(); cam.matrixWorldInverse.copy(cam.matrixWorld).invert();
    U.uShadowM.value.copy(bias).multiply(cam.projectionMatrix).multiply(cam.matrixWorldInverse); U.uShadowC.value.x = c.x; U.uShadowC.value.y = c.z;
    const was = hide.map(o => o.visible); hide.forEach(o => { o.visible = false; }); trees.casting(true); scene.overrideMaterial = mat;
    renderer.getClearColor(old); renderer.setClearColor(0x000000, 1); renderer.setRenderTarget(target); renderer.clear(); renderer.render(scene, cam); renderer.setClearColor(old, 1); renderer.setRenderTarget(null);
    scene.overrideMaterial = null; trees.casting(false); hide.forEach((o, i) => { o.visible = was[i]; });
  } };
}
