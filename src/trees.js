// trees.js: every tree crown found in the 2025 LiDAR scan, at its measured position, height and approximate width.
// data/trees.bin is Int16 x5 per tree: x*10, z*10, height*10, crown radius*100, evergreen score*100.
// Near you a tree is a trunk plus clumps of leaf cards lit as one soft ball; far away it is a small painted shape.
// Species are not known, so leaf colours are a plausible October mix that varies in groves.
import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js';
import { U, LIGHT, FOG, palette } from './look.js';
import { inside, rng, Grid } from './geom.js';
const CELL = 84;
// where Google Street View shows pines and spruces, the scan's evergreen score is trusted sooner: [x0, z0, x1, z1]
const PINES = [[-250, 185, -165, 295], [-215, 165, -120, 240], [318, -60, 375, 190], [285, -135, 335, -60], [-330, 380, -240, 470], [-440, 400, -370, 465], [-400, 400, -330, 470]];

function leafTexture() { // left half: a clump of round leaves; right half: a drooping evergreen spray
  const c = document.createElement('canvas'); c.width = 256; c.height = 128; const g = c.getContext('2d'), r = rng(5); g.fillStyle = '#fff';
  for (let i = 0; i < 58; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * 44, s = 7 + r() * 5; g.save(); g.translate(64 + Math.cos(a) * q, 64 + Math.sin(a) * q); g.rotate(r() * 6.283); g.beginPath(); g.ellipse(0, 0, s * 1.35, s * .72, 0, 0, 7); g.fill(); g.restore(); }
  for (let i = 0; i < 90; i++) { const y = 8 + r() * 100, w = (1 - y / 125) * 50 + 8; const x = 192 + (r() - .5) * w * 2; g.save(); g.translate(x, 122 - y); g.rotate((x - 192) / 70 + (r() - .5) * .5); g.beginPath(); g.ellipse(0, 0, 3.6, 13, 0, 0, 7); g.fill(); g.restore(); }
  const t = new THREE.CanvasTexture(c); t.anisotropy = 4; return t;
}
function finish(g, tint, shade, normal, uv) { // per vertex: aL = (tint, shade, sway), normal, uv (x < 0: solid)
  g = g.index ? g.toNonIndexed() : g; const p = g.attributes.position, n = p.count, L = new Float32Array(n * 3), v = new THREE.Vector3(), nr = g.attributes.normal;
  for (let i = 0; i < n; i++) { v.fromBufferAttribute(p, i); L.set([tint, typeof shade === 'function' ? shade(v) : shade, tint * v.y], i * 3); if (normal) { normal(v); v.normalize(); nr.setXYZ(i, v.x, v.y, v.z); } if (!uv) g.attributes.uv.setXY(i, uv === null ? -2 - g.attributes.uv.getX(i) : -1, -1); } // -2 to -3: round the trunk, for the bark
  g.setAttribute('aL', new THREE.BufferAttribute(L, 3)); return g;
}
function prototypes() { // unit trees: 1 m tall, crown radius 1
  const r = rng(11), round = v => v.set(v.x, (v.y - .5) * 2.6, v.z), tone = v => .74 + .38 * v.y;
  const stem = (h, w, k = 8) => finish(new THREE.CylinderGeometry(w * .5, w, h + .3, k, 1, true).translate(0, h / 2 - .15, 0), 0, 1, null, null); // runs on below the ground, so a lifted crown still stands on its trunk
  const broad = [stem(.62, .075)], fir = [stem(.3, .07)], mid = [stem(.62, .075, 5)], firMid = [stem(.3, .07, 5)];
  for (const [a, y, l] of [[.4, .4, .5], [2.5, .45, .45], [4.4, .38, .5]]) broad.push(finish(new THREE.CylinderGeometry(.02, .04, l, 4, 1, true).translate(0, l / 2, 0).rotateZ(-.95).scale(1.1, .45, 1.1).rotateY(a).translate(0, y, 0), 0, 1, null, null));
  const puffs = [[0, .74, 0, .66, .23], [.42, .56, .2, .5, .17], [-.38, .6, -.28, .5, .17], [.05, .55, -.5, .44, .15], [-.3, .52, .45, .46, .15], [.3, .72, -.3, .42, .15]];
  for (const [x, y, z, s, sy] of puffs) {
    broad.push(finish(new THREE.IcosahedronGeometry(1, 1).scale(s * .8, sy * .8, s * .8).translate(x, y, z), 1, v => tone(v) * .84, round)); mid.push(finish(new THREE.IcosahedronGeometry(1, 1).scale(s * .84, sy * .84, s * .84).translate(x, y, z), 1, v => tone(v) * .88, round));
    for (let k = 0; k < 11; k++) {
      const u = 1 - 2 * (k + .5) / 11, a = k * 2.4 + r(), q = Math.sqrt(1 - u * u), d = new THREE.Vector3(Math.cos(a) * q, u, Math.sin(a) * q), g = new THREE.PlaneGeometry(.62, .62), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, uv.getX(i) * .5);
      const face = d.clone().add(new THREE.Vector3(r() - .5, r() - .5, r() - .5).multiplyScalar(.9)).normalize();
      g.rotateZ(r() * 6.28).applyQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 0, 1), face)).scale(1, .36, 1).translate(x + d.x * s * .88, y + d.y * sy * .88, z + d.z * s * .88);
      const card = finish(g, 1, v => tone(v) * (.95 + (k % 3) * .05), round, true); broad.push(card); if (k % 2 === 0) mid.push(card);
    }
  }
  for (let t = 0; t < 5; t++) { const y = .12 + t * .165, w = 1 - t * .185, h = .34 - t * .015;
    fir.push(finish(new THREE.ConeGeometry(w * .72, h, 8, 1, true).translate(0, y + h / 2, 0), 1, v => (.72 + .4 * v.y) * .86, v => v.set(v.x, .35, v.z))); firMid.push(fir.at(-1));
    const n = 9 - t; for (let k = 0; k < n; k++) { const a = (k + t * .5) / n * 6.283, g = new THREE.PlaneGeometry(.72 * w + .1, .92 * w, 1, 1), uv = g.attributes.uv; for (let i = 0; i < 4; i++) uv.setX(i, .5 + uv.getX(i) * .5);
      g.rotateX(Math.PI).translate(0, -.32 * w, 0).rotateX(-1.02).scale(1, .3, 1).translate(0, y + h * .86, w * .12).rotateY(a); fir.push(finish(g, 1, v => .78 + .42 * v.y, v => v.set(v.x, .3, v.z), true)); firMid.push(fir.at(-1)); } }
  const join = l => mergeVertices(mergeGeometries(l)); // corners shared by neighbouring triangles are worked out once
  return [[join(broad), join(mid), join([finish(new THREE.CylinderGeometry(.06, .08, .45, 3, 1, true).translate(0, .22, 0), 0, 1), finish(new THREE.IcosahedronGeometry(1, 1).scale(.86, .31, .86).translate(0, .67, 0), 1, tone, round)])],
    [join(fir), join(firMid), mergeVertices(finish(new THREE.ConeGeometry(.86, .92, 6, 1, true).translate(0, .54, 0), 1, v => .72 + .42 * v.y, v => v.set(v.x, .3, v.z)))]];
}
const material = (time, leaf) => new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...U, uTime: time, uLeaf: { value: leafTexture() }, uTrunk: { value: new THREE.Color(palette.trunk) } }, defines: leaf ? { LEAF: 1 } : {},
  vertexShader: /* glsl */`
    attribute vec3 aL; uniform float uTime; uniform vec3 uTrunk; varying vec3 vCol, vN, vWorld; varying vec2 vUv2;
    void main() {
      vec4 wp = instanceMatrix * vec4(position, 1.0); vec3 o = instanceMatrix[3].xyz;
      #ifdef LEAF
      wp.xz += vec2(0.8, 0.45) * aL.z * (sin(uTime * 1.1 + o.x * 0.08 + o.z * 0.06) * 0.10 + sin(uTime * 3.1 + wp.x * 1.3 + wp.y * 1.1) * 0.035);
      #endif
      vCol = mix(uTrunk, instanceColor * aL.y, aL.x); vWorld = wp.xyz; vUv2 = uv;
      vec3 k = vec3(length(instanceMatrix[0].xyz), length(instanceMatrix[1].xyz), length(instanceMatrix[2].xyz)); vN = normalize(mat3(instanceMatrix) * (normal / k)); // keep the soft ball shape on stretched trees
      gl_Position = projectionMatrix * viewMatrix * wp;
    }`,
  fragmentShader: /* glsl */`${LIGHT}${FOG}
    uniform sampler2D uLeaf; uniform mediump sampler2DArray uAlb, uNrm; varying vec3 vCol, vN, vWorld; varying vec2 vUv2;
    void main() {
      #ifdef LEAF
      if (vUv2.x > -0.5 && texture2D(uLeaf, clamp(vUv2, 0.004, 0.996)).a < 0.45) discard;
      #endif
      vec3 n = normalize(vN), v = normalize(vWorld - cameraPosition); float ndl = dot(n, uSunDir); vec3 c;
      #ifdef LEAF
      vec2 q = vec2(-2.0 - vUv2.x, vWorld.y * 0.6), qx = dFdx(q), qy = dFdy(q);
      if (vUv2.x < -1.5) { // bark
        vec4 A = textureGrad(uAlb, vec3(q, 13.0), qx, qy), N = textureGrad(uNrm, vec3(q, 13.0), qx, qy); vec3 b = normalize(n + (vec3(n.z, 0.0, -n.x) * (N.x * 2.0 - 1.0) + vec3(0.0, N.y * 2.0 - 1.0, 0.0)) * 0.9);
        c = light(vCol * A.rgb * 2.0, n, b, sunVis(vWorld, n), N.a * canopy(vWorld)) * mix(1.0, N.a, 0.5);
      } else {
      #else
      {
      #endif
      c = light(vCol, n, n, smoothstep(0.02, 0.10, ndl), 1.0);
      c += through(vCol, n, vWorld, 1.0, 0.55) * (1.0 - smoothstep(0.1, 0.5, ndl)); // sun glowing through leaves
      }
      gl_FragColor = vec4(fog(c, vWorld), 1.0);
      #include <colorspace_fragment>
    }` });

export function buildTrees(raw, data, heightAt, buildings, ground, clear = [], deckAt = () => -Infinity) {
  const r = rng(42), cells = new Map(), trunks = new Grid(8), time = { value: 0 }; let count = 0, ever = 0;
  // The ground a crown hangs over is not level. Find how far its low branches would reach into a slope or a raised floor (stairs, plazas,
  // walkways: any height up to the treetop), and lift them clear. The treetop stays at its measured height, so the tree keeps its size; a
  // crown that still cannot clear is drawn narrower. In a low raised bed
  // the tree stands on the bed. null: the trunk itself would come up through a floor.
  const settle = (x, z, h, w0, kind) => {
    const g0 = heightAt(x, z), top = g0 + h, on = deckAt(x, z, g0 + 1.3), base = Math.max(g0, on), full = top - base, low = kind ? .11 : .32, cap = full * .28; if (deckAt(x, z, top + 1.2) > base + .3) return null;
    let lift = 0, w = w0;
    for (let go = 0; go < 7; go++) { lift = 0; for (let ring = 1; ring <= 4; ring++) for (let k = 0; k < 20; k++) { const a = k * .31416, q = w * ring * .35, gx = x + Math.cos(a) * q, gz = z + Math.sin(a) * q, d = deckAt(gx, gz, top + 1.2), y = Math.max(heightAt(gx, gz) + .22, d > base + .3 ? d + 1 : d + .22); lift = Math.max(lift, (y - base - low * full) / (1 - low)); } // a metre over raised floors, for the railings
      if (lift <= cap) return [base + lift, full - lift, w, w / w0]; w *= .8; }
    return [base + cap, full - cap, w, 0];
  };
  // The scan sees treetops, so a trunk beside a staircase can be mapped under it. Look for open ground within 4 m; failing that, leave the tree out.
  const free = (x, z) => !ground.isWater(x, z) && !ground.isRoad(x, z) && !ground.isPaved(x, z) && !buildings.grid.at(x, z).some(b => inside(b.rings, x, z));
  const place = (x, z, h, w, kind) => {
    let s = settle(x, z, h, w, kind); if (s && s[3] >= .5) return [x, z, s]; let best = s && s[3] ? [x, z, s] : null;
    for (let d = .5; d <= 4; d += .5) for (let k = 0; k < 16; k++) { const a = k * .3927, px = x + Math.cos(a) * d, pz = z + Math.sin(a) * d; if (!free(px, pz) || !(s = settle(px, pz, h, w, kind)) || s[3] <= (best ? best[2][3] : 0)) continue; best = [px, pz, s]; if (s[3] >= .6) { fixed.moved.push([x, z, px, pz]); return best; } }
    if (best) { if (best[0] !== x || best[1] !== z) fixed.moved.push([x, z, best[0], best[1]]); } else fixed.dropped.push([x, z, h]); return best;
  }, fixed = { moved: [], dropped: [] };
  for (let i = 0; i < raw.length; i += 5) {
    let x = raw[i] / 10, z = raw[i + 1] / 10; const h = raw[i + 2] / 10, rad = raw[i + 3] / 100;
    if (ground.isWater(x, z) || ground.isRoad(x, z) || buildings.grid.at(x, z).some(b => inside(b.rings, x, z))) continue; // lamp posts, boats, roof clutter
    if (h < 1) continue; // eleven points in the scan with no height: not trees
    if (clear.some(c => x > c[0] && z > c[1] && x < c[2] && z < c[3] && h < c[4])) continue; // [x0, z0, x1, z1, height]: towers and pergolas the scan took for trees
    const kind = raw[i + 4] > (PINES.some(c => x > c[0] && z > c[1] && x < c[2] && z < c[3]) ? 62 : 85) && h > 4 ? 1 : 0, key = `${Math.floor(x / CELL)},${Math.floor(z / CELL)}`;
    const at = place(x, z, h, kind ? Math.min(rad, h * .24) : rad, kind); if (!at) continue; x = at[0]; z = at[1];
    if (!cells.has(key)) cells.set(key, [[], []]);
    cells.get(key)[kind].push([x, z, at[2]]); count++; ever += kind;
    if (h > 3.5) trunks.add([x, z, Math.min(.45, .08 + h * .016)], x - .8, z - .8, x + .8, z + .8);
  }
  const protos = prototypes(), nearM = material(time, true), farM = material(time, false), group = new THREE.Group(), list = [], m = new THREE.Matrix4(), q = new THREE.Quaternion(), col = new THREE.Color(), up = new THREE.Vector3(0, 1, 0);
  const crowns = palette.crowns.map(c => new THREE.Color(c)), conifer = new THREE.Color(palette.conifer), grove = (x, z) => (Math.sin(x / 41 + 1) + Math.sin(z / 33 + 2) + Math.sin((x + z) / 57)) / 6 + .5;
  for (const kinds of cells.values()) kinds.forEach((pts, kind) => {
    if (!pts.length) return;
    const near = new THREE.InstancedMesh(protos[kind][0], nearM, pts.length), mid = new THREE.InstancedMesh(protos[kind][1], nearM, pts.length), far = new THREE.InstancedMesh(protos[kind][2], farM, pts.length);
    pts.forEach(([x, z, [y, tall, w]], i) => {
      q.setFromAxisAngle(up, r() * 6.283);
      m.compose(new THREE.Vector3(x, y - .05, z), q, new THREE.Vector3(w, tall + .05, w)); near.setMatrixAt(i, m);
      col.copy(kind ? conifer : crowns[Math.min(crowns.length - 1, Math.floor((grove(x, z) * .55 + r() * .45) * crowns.length))]).offsetHSL((r() - .5) * .03, (r() - .5) * .08, (r() - .5) * .07); near.setColorAt(i, col);
    });
    near.computeBoundingSphere(); for (const o of [mid, far]) { o.instanceMatrix = near.instanceMatrix; o.instanceColor = near.instanceColor; o.boundingSphere = near.boundingSphere; }
    list.push({ near, mid, far, s: near.boundingSphere }); group.add(near, mid, far);
  });
  const api = { group, trunks, time, range: 40, reach: 170, stats: { trees: count, evergreen: ever, ...fixed },
    casting(on) { if (on) for (const c of list) { c.near.visible = c.mid.visible = false; c.far.visible = true; } },
    update(cam) { for (const c of list) { const d = c.s.center.distanceTo(cam) - c.s.radius; c.near.visible = d < api.range; c.mid.visible = d >= api.range && d < api.reach; c.far.visible = d >= api.reach; } } };
  return api;
}
