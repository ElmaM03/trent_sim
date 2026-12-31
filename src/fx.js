// fx.js: small effects for Late for Class and flying: stars round a stunned head, a beam over the finish, sparks behind a flyer.
import * as THREE from 'three';
import { U } from './look.js';

export function createFx(small) {
  const group = new THREE.Group(), time = { value: 0 };
  // ---- stars: five per dizzy person, circling the head
  const shape = new THREE.Shape(); for (let i = 0; i < 10; i++) { const a = i / 10 * Math.PI * 2 + Math.PI / 2, r = i % 2 ? .042 : .1; shape[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r); }
  const N = 5, MAX = 10, stars = new THREE.InstancedMesh(new THREE.ExtrudeGeometry(shape, { depth: .03, bevelEnabled: false }).translate(0, 0, -.015), new THREE.MeshBasicMaterial({ color: '#ffd23f' }), N * MAX); stars.frustumCulled = false; stars.count = 0;
  const o = new THREE.Object3D(), dizzy = []; // [thing with x, y, z, seconds left, total]
  // ---- the finish: a tall soft beam you can see across campus
  const beam = new THREE.Mesh(new THREE.CylinderGeometry(1.7, 1.7, 70, 28, 1, true).translate(0, 35, 0), new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uT: time },
    vertexShader: 'varying vec2 vUv; varying float vE; void main() { vUv = uv; vec4 w = modelMatrix * vec4(position, 1.0); vec3 n = normalize(mat3(modelMatrix) * normal), v = cameraPosition - w.xyz; v.y = 0.0; vE = abs(dot(n, normalize(v))); gl_Position = projectionMatrix * viewMatrix * w; }',
    fragmentShader: `uniform float uT; varying vec2 vUv; varying float vE; void main() { float up = pow(1.0 - vUv.y, 1.4), band = 0.75 + 0.25 * sin(vUv.y * 60.0 - uT * 5.0); gl_FragColor = vec4(1.0, 0.72, 0.20, up * band * smoothstep(0.0, 0.7, vE) * 0.55);
      #include <colorspace_fragment>
    }` })); beam.visible = false; beam.renderOrder = 5;
  // ---- sparks: a ring of points written here, faded in the shader
  const M = small ? 160 : 420, at = new THREE.BufferAttribute(new Float32Array(M * 4).fill(-99), 4).setUsage(THREE.DynamicDrawUsage), g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(M * 3), 3)); g.setAttribute('aP', at);
  const sparks = new THREE.Points(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uT: time, uSunColor: U.uSunColor },
    vertexShader: 'attribute vec4 aP; uniform float uT; varying float vA; void main() { float t = (uT - aP.w) / 1.3; if (t < 0.0 || t > 1.0) { gl_Position = vec4(2.0); gl_PointSize = 0.0; return; } vA = (1.0 - t) * (1.0 - t); vec4 c = viewMatrix * vec4(aP.xyz + vec3(sin(aP.w * 40.0), -0.8, cos(aP.w * 31.0)) * t * 0.5, 1.0); gl_Position = projectionMatrix * c; gl_PointSize = min(26.0, (0.6 + 0.4 * sin(aP.w * 90.0)) * 90.0 / max(1.0, -c.z)); }',
    fragmentShader: 'varying float vA; void main() { float r = length(gl_PointCoord - 0.5) * 2.0; gl_FragColor = vec4(vec3(1.0, 0.78, 0.35) * vA * (1.0 - smoothstep(0.0, 1.0, r)) * 0.8, 1.0); }' })); sparks.frustumCulled = false; sparks.renderOrder = 6; sparks.visible = false;
  let next = 0, last = -99; group.add(stars, beam, sparks);
  return { group, beam,
    stun(who, s = .3) { const d = dizzy.find(q => q[0] === who); if (d) { d[1] = d[2] = s; return; } if (dizzy.length < MAX) dizzy.push([who, s, s]); },
    spark(x, y, z, n = 1, wide = .5) { for (let i = 0; i < n; i++) { at.setXYZW(next, x + (Math.random() - .5) * wide, y + (Math.random() - .5) * wide, z + (Math.random() - .5) * wide, time.value + i * .002); next = (next + 1) % M; } at.needsUpdate = true; last = time.value; },
    update(dt) { time.value += dt; sparks.visible = time.value - last < 1.4; let n = 0;
      for (let i = dizzy.length - 1; i >= 0; i--) { const d = dizzy[i]; d[1] -= dt; if (d[1] < -.22) { dizzy.splice(i, 1); continue; } const p = d[0].pos || d[0], w = d[0].state || d[0], hx = Math.sin(w.yaw) * Math.sin(w.lean) * 1.75, hz = Math.cos(w.yaw) * Math.sin(w.lean) * 1.75, hy = 1.88 * Math.cos(w.lean), k = Math.min(1, (d[2] - d[1]) / .06) * Math.min(1, 1 + d[1] / .22); // they linger for a blink after the stun
        for (let j = 0; j < N; j++) { const a = j / N * 6.283 + time.value * 9; o.position.set(p.x + hx + Math.cos(a) * .36, p.y + hy + Math.sin(a * 2 + j) * .05, p.z + hz + Math.sin(a) * .36); o.rotation.set(0, time.value * 7 + j, 0); o.scale.setScalar(k * 1.15); o.updateMatrix(); stars.setMatrixAt(n++, o.matrix); } }
      stars.count = n; stars.visible = n > 0; if (n) stars.instanceMatrix.needsUpdate = true; } };
}
