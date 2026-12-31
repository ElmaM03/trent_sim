// look.js: the whole look in one place. Midday in mid-October, cozy but accurate: soft two-tone (cel) light, cool
// blue shade, hazy distance, autumn leaves. Every material uses the same light and fog, so change it here.
import * as THREE from 'three';

export const palette = {
  wall: '#d9cfbf', wallJitter: 0.035, roof: '#a9a59d', roofPitched: '#8d857b', trim: '#ebe3d3', base: '#b5aa98', glass: '#4f6470',
  ground: '#b9a55a', lawn: '#8fa948', wood: '#a8743a', pitch: '#86a844', litter: ['#d9822b', '#c8502a', '#e0ac38', '#9c6a35'],
  water: '#2f6f86', path: '#bcb6a9', dirt: '#b08d5f', road: '#8b8a8c', brick: '#c07a58', concrete: '#d3cabb', steps: '#c9bfae',
  marsh: '#b58e48',
  crowns: ['#e08a2a', '#d4632a', '#e8b43a', '#c9472c', '#dd9d34', '#b9a13c', '#a8662f'], conifer: '#4d7347', trunk: '#75604d',
  skyTop: '#3f8fd6', skyMid: '#8cc4ea', horizon: '#d8e8ec', horizonSun: '#f6ecd2', sun: '#fff3cf',
  sunElevation: 38, sunAzimuth: 200,       // where the midday sun really is here in October (degrees, from north)
  sunTint: [1.10, 1.02, 0.86], shadeMul: [0.50, 0.60, 0.80], bounce: [0.10, 0.07, 0.03],
  fog: [0.00034, 0.00010, 1 / 40, 0.86], fogDesat: 0.08,
};

const v3 = a => new THREE.Vector3(...a);
const lin = hex => new THREE.Color(hex);
const sunDir = () => {
  const e = THREE.MathUtils.degToRad(palette.sunElevation), a = THREE.MathUtils.degToRad(palette.sunAzimuth);
  return new THREE.Vector3(Math.sin(a) * Math.cos(e), Math.sin(e), -Math.cos(a) * Math.cos(e)); // -z is north
};

// Shared uniforms: every material spreads these in, so changing one value here changes the whole world.
export const U = {
  uSunDir: { value: sunDir() }, uSunTint: { value: v3(palette.sunTint) }, uShadeMul: { value: v3(palette.shadeMul) },
  uBounce: { value: v3(palette.bounce) }, uHorizon: { value: lin(palette.horizon) }, uHorizonSun: { value: lin(palette.horizonSun) },
  uFog: { value: new THREE.Vector4(...palette.fog) }, uFogDesat: { value: palette.fogDesat },
  uMan: { value: new THREE.Vector3(0, -999, 0) }, uShadow: { value: null }, uShadowM: { value: new THREE.Matrix4() }, uShadowC: { value: new THREE.Vector4(0, 0, 0.001, 0.1) },
  // the finer look (surface.js, shadow.js, sky.js, reflect.js, crowd.js fill these in)
  uDetail: { value: null }, uCanopy: { value: null }, uCanopyR: { value: new THREE.Vector4(0, 0, 1, 1) }, uEnv: { value: null }, uShadowD: { value: null }, uSoft: { value: 1 }, uFine: { value: 1 },
  uMir: { value: null }, uMirM: { value: new THREE.Matrix4() }, uMirP: { value: new THREE.Vector4(0, 1, 0, 1e6) }, uMir2: { value: null }, uMir2M: { value: new THREE.Matrix4() }, uMir2P: { value: new THREE.Vector4(0, 1, 0, 1e6) },
  uMen: { value: Array.from({ length: 8 }, () => new THREE.Vector3(0, -999, 0)) }, uMenN: { value: 0 },
  uAlb: { value: null }, uAlbHi: { value: null }, uNrm: { value: null }, uNrmHi: { value: null }, uSharp: { value: 0 }, uRich: { value: 1 }, // materials.js
  uSkyTop: { value: lin(palette.skyTop) }, uSkyMid: { value: lin(palette.skyMid) }, uSunColor: { value: lin(palette.sun) },
};

// Cel light: lit or shade with a tight painted edge, plus one brighter step where a surface faces the sun squarely.
// Shade multiplies the surface's own colour, so red leaves stay red. sunVis() is the cast shadow (shadow.js).
export const LIGHT = /* glsl */`
uniform vec3 uSunDir, uSunTint, uShadeMul, uBounce, uMan;
uniform sampler2DShadow uShadow; uniform mat4 uShadowM; uniform vec4 uShadowC; // C: centre x, z, radius, texel in metres
float luma(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
uniform sampler2D uShadowD, uCanopy; uniform vec4 uCanopyR; uniform float uSoft, uFine; uniform mediump sampler2DArray uDetail; uniform samplerCube uEnv;
uniform sampler2D uMir, uMir2; uniform mat4 uMirM, uMir2M; uniform vec4 uMirP, uMir2P; // planar mirrors: water, and the nearest wall of glass (plane: normal, distance)
#ifdef CROWD
uniform vec3 uMen[8]; uniform int uMenN;
#endif
float body(vec3 p, vec3 man) { // a person's own shadow: legs, body, then a round head
  vec2 m = man.xz - p.xz; float k = dot(m, uSunDir.xz) / dot(uSunDir.xz, uSunDir.xz), y = p.y + k * uSunDir.y - man.y;
  if (k < 0.02 || k > 6.0 || y < -0.1 || y > 1.84) return 1.0;
  float h = (y - 1.62) / 0.23, w = y > 1.42 ? 0.18 * sqrt(max(0.0, 1.0 - h * h)) : mix(0.13, 0.25, smoothstep(0.6, 0.95, y)) - 0.1 * smoothstep(1.28, 1.42, y), s = 0.015 + 0.03 * k; // softer the further it falls
  return smoothstep(w - s, w + s, length(m - k * uSunDir.xz));
}
float people(vec3 p, vec3 n) {
  float v = body(p, uMan);
  #ifdef CROWD
  if (n.y > 0.6) for (int i = 0; i < uMenN; i++) v *= body(p, uMen[i]);
  #endif
  return v;
}
// Soft sun shadows: look for what blocks the sun, and blur more the further away it is. A step stays crisp, a treetop is soft.
float sunVis(vec3 p, vec3 n) {
  #ifdef QUICK
  // grass and leaves: one filtered read each, there are thousands of them
  float e1 = distance(p.xz, uShadowC.xy) / uShadowC.z, q1 = e1 < 1.0 ? mix(texture(uShadow, (uShadowM * vec4(p + n * (0.05 + uShadowC.w * 1.2), 1.0)).xyz), 1.0, smoothstep(0.8, 1.0, e1)) : 1.0; return q1 * body(p, uMan);
  #endif
  float v = 1.0, edge = distance(p.xz, uShadowC.xy) / uShadowC.z;
  if (edge < 1.0 && dot(n, uSunDir) > 0.0) {
    float R = uShadowC.z / 0.96, size = 2.0 * R; vec3 q = (uShadowM * vec4(p + n * (0.05 + uShadowC.w * 1.2), 1.0)).xyz;
    vec3 X = vec3(uShadowM[0][0], uShadowM[1][0], uShadowM[2][0]) * size, Y = vec3(uShadowM[0][1], uShadowM[1][1], uShadowM[2][1]) * size;
    vec2 g = clamp(vec2(dot(n, X), dot(n, Y)) / max(dot(n, uSunDir), 0.15), -4.0, 4.0) / 899.0; // the surface's own slope, so wide blurs do not shade themselves
    float pen = 0.13; int N = 5; bool deep = false;
    if (uSoft > 0.5) {
      float sum = 0.0, c = 0.0;
      for (int i = 0; i < 6; i++) { float a = float(i) * 2.4 + 0.6, r = sqrt((float(i) + 0.5) / 6.0) * 1.1; vec2 o = vec2(cos(a), sin(a)) * r; float b = 1.0 - texture(uShadowD, q.xy + o / size).r, z = q.z + dot(o, g); if (b < z - 0.0007) { sum += z - b; c += 1.0; } }
      deep = c > 5.5; pen = c > 0.0 ? clamp(sum / c * 899.0 * 0.055, 0.09, 1.0) : 0.10; pen = mix(0.10, pen, smoothstep(0.0, 3.5, c)); if (c > 0.0) N = 10; // open sun and deep shade are settled already; only edges need the full blur
    }
    v = 0.0; float mid = deep || N == 10 ? 0.0 : texture(uShadow, q); // nothing near blocks the sun: one filtered read settles it, unless it finds an edge
    if (mid > 0.999) v = float(N); else if (!deep) for (int i = 0; i < N; i++) { float a = float(i) * 2.39996, r = sqrt((float(i) + 0.5) / float(N)) * pen; vec2 o = vec2(cos(a), sin(a)) * r; v += texture(uShadow, vec3(q.xy + o / size, q.z + dot(o, g))); }
    v = mix(smoothstep(0.04, 0.96, v / float(N)), 1.0, smoothstep(0.8, 1.0, edge));
  }
  return v * people(p, n);
}
// Ambient occlusion baked from the tree scan and the building outlines: less sky light under crowns and beside walls
float canopy(vec3 p) { vec2 c = texture(uCanopy, (p.xz - uCanopyR.xy) / uCanopyR.zw).rg; return (1.0 - 0.34 * smoothstep(0.05, 0.9, c.r)) * (1.0 - 0.30 * c.g); }
// Normal map, height and roughness, laid flat on floors and upright on walls. Returns the bent normal; h and rough come out too.
vec3 bump(vec3 n, vec3 p, float layer, float scale, float amt, out float h, out float rough) {
  vec3 t = abs(n.y) > 0.75 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(-n.z, 0.0, n.x)), b = abs(n.y) > 0.75 ? vec3(0.0, 0.0, 1.0) : vec3(0.0, 1.0, 0.0);
  vec4 d = texture(uDetail, vec3(vec2(dot(p, t), dot(p, b)) * scale, layer)); h = d.b; rough = d.a;
  return normalize(n + (t * (d.x * 2.0 - 1.0) + b * (d.y * 2.0 - 1.0)) * amt * uFine);
}
// Sun glint (GGX) and sky reflection for a surface of this roughness
vec3 gloss(vec3 n, vec3 p, float rough, float shadow) {
  vec3 v = normalize(cameraPosition - p), h = normalize(v + uSunDir); float a = rough * rough, a2 = a * a, nh = max(dot(n, h), 0.0), nv = clamp(dot(n, v), 0.0, 1.0), nl = max(dot(n, uSunDir), 0.0), d = nh * nh * (a2 - 1.0) + 1.0;
  float fr = 0.04 + 0.96 * pow(1.0 - max(dot(v, h), 0.0), 5.0), fe = 0.04 + max(1.0 - rough - 0.04, 0.0) * pow(1.0 - nv, 5.0);
  vec3 r = reflect(-v, n); r.y = abs(r.y);
  return uSunTint * min(a2 / (3.1416 * d * d) * fr * nl / max(0.25, 4.0 * nl * nv), 3.0) * shadow * 2.4 + min(textureLod(uEnv, r, rough * 6.0).rgb, vec3(1.2)) * fe * 0.6;
}
vec3 mirrored(sampler2D t, mat4 m, vec3 p, vec2 wob, vec3 other) { vec4 q = m * vec4(p, 1.0); vec2 u = q.xy / q.w + wob; float e = smoothstep(0.0, 0.04, min(min(u.x, 1.0 - u.x), min(u.y, 1.0 - u.y))); return mix(other, texture(t, clamp(u, 0.002, 0.998)).rgb, q.w > 0.0 ? e : 0.0); }
// Window glass: its own dark tint looking in, the real surroundings at a glance. The nearest big pane is a true mirror, the rest use the sky.
vec3 glassy(vec3 base, vec3 n, vec3 p, float shadow) {
  vec3 v = normalize(cameraPosition - p); float nv = abs(dot(n, v)), f = 0.13 + 0.80 * pow(1.0 - nv, 3.5); if (dot(n, v) < 0.0) n = -n;
  vec2 wob = (texture(uDetail, vec3(p.xz * 0.05 + p.y * 0.07, 2.0)).xy - 0.5) * 0.02; vec3 r = reflect(-v, n + vec3(wob.x, wob.y, wob.x)); vec3 s = min(textureLod(uEnv, vec3(r.x, max(r.y, -0.25), r.z), 0.5).rgb, vec3(1.4));
  if (dot(n, uMir2P.xyz) > 0.995 && abs(dot(p, uMir2P.xyz) - uMir2P.w) < 0.12) s = mirrored(uMir2, uMir2M, p, wob * 0.6, s);
  vec3 h = normalize(v + uSunDir); return base * mix(uShadeMul, uSunTint, 0.55 * shadow) * (1.0 - f) + s * f + uSunTint * pow(max(dot(n, h), 0.0), 700.0) * 3.0 * shadow;
}
// Light coming through thin things (leaves, grass, ears): strongest looking toward the sun
vec3 through(vec3 albedo, vec3 n, vec3 p, float shadow, float thin) { vec3 v = normalize(p - cameraPosition); float b = pow(max(dot(v, normalize(uSunDir - n * 0.35)), 0.0), 4.0) + 0.22 * max(-dot(n, uSunDir), 0.0); return albedo * albedo * vec3(1.9, 1.5, 0.7) * uSunTint * b * thin * shadow; }
// Skin: light creeps past the edge of the shade and reddens there
vec3 skin(vec3 albedo, vec3 n, float shadow) { float d = dot(n, uSunDir); vec3 w = smoothstep(vec3(-0.45, -0.18, -0.10), vec3(0.30, 0.22, 0.18), vec3(d)); return albedo * mix(uShadeMul * vec3(1.12, 1.0, 0.95), uSunTint, w * shadow); }
vec3 light(vec3 albedo, vec3 g, vec3 n, float shadow, float ao) { // g: the real surface, which decides lit or shade; n: with its bumps, for relief
  float ndl = dot(g, uSunDir), lit = smoothstep(0.0, 0.09, ndl) * shadow, wall = 1.0 - abs(g.y), k = dot(n, uSunDir) - ndl;
  vec3 sky = textureLod(uEnv, vec3(n.x, max(n.y, -0.2), n.z), 6.0).rgb; sky = mix(vec3(1.0), sky / max(luma(sky), 0.05), 0.22);
  vec3 sun = albedo * uSunTint * (0.93 + 0.13 * smoothstep(0.62, 0.70, ndl)) * (1.0 + 0.9 * k) * mix(1.0, ao, 0.35);
  vec3 shade = (albedo * uShadeMul * sky * (0.94 + 0.14 * smoothstep(-0.2, 0.9, g.y)) * (1.0 + 0.35 * (n.y - g.y) + 0.25 * k) + albedo * uBounce * wall) * ao;
  return mix(shade, sun, lit);
}
vec3 twoTone(vec3 albedo, vec3 n, float shadow) {
  float ndl = dot(n, uSunDir), lit = smoothstep(0.0, 0.09, ndl) * shadow, wall = 1.0 - abs(n.y);
  vec3 sun = albedo * uSunTint * (0.93 + 0.13 * smoothstep(0.62, 0.70, ndl));
  vec3 shade = albedo * uShadeMul * (0.94 + 0.14 * smoothstep(-0.2, 0.9, n.y)) + albedo * uBounce * wall;
  return mix(shade, sun, lit);
}
float rim(vec3 n, vec3 p) { float f = 1.0 - max(dot(n, normalize(cameraPosition - p)), 0.0); return smoothstep(0.62, 0.70, f) * smoothstep(-0.3, 0.5, dot(n, uSunDir)); }`;

// What a wall is made of (materials.js), and what the weather has done to it. Shared by the landmarks, the ordinary buildings and the walkways.
export const WALL = /* glsl */`
uniform mediump sampler2DArray uAlb, uAlbHi, uNrm, uNrmHi; uniform float uSharp, uRich; vec3 gDX, gDY; // gDX, gDY: set at the top of main()
const float TILE[9] = float[9](2.4, 2.4, 2.5, 2.0, 2.4, 2.0, 2.0, 2.4, 2.0), DEEP[9] = float[9](0.0, 0.030, 0.0, 0.014, 0.0, 0.0, 0.020, 0.012, 0.016), SHINE[9] = float[9](0.20, 0.22, 0.20, 0.25, 0.25, 0.45, 0.10, 0.15, 0.15);
const vec2 UNIT[9] = vec2[9](vec2(0.0), vec2(0.0), vec2(4.0, 10.0), vec2(10.0, 15.0), vec2(0.0), vec2(0.0), vec2(0.0), vec2(6.0, 6.0), vec2(7.0, 1.0)); // brick and block may only shift by whole units
struct Surf { vec3 col, n; float rough, ao, h; };
float hash1(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
vec4 pick(sampler2DArray a, sampler2DArray b, vec2 uv, vec2 dx, vec2 dy, float L) { vec4 c = textureGrad(a, vec3(uv, L), dx, dy); return uSharp > 0.0 ? mix(c, textureGrad(b, vec3(uv, L), dx, dy), uSharp) : c; }
vec2 shift(float i, vec2 unit) { vec2 o = fract(i * vec2(0.618034, 0.754878) + 0.37); return unit.x > 0.0 ? floor(o * unit) / unit : o; }
// wear.x: metres above the ground, wear.y: metres below the top edge of this piece of wall, wear.z: how wide the piece is
Surf wall(vec3 base, vec3 n, vec3 p, int L, vec3 wear, bool turn) {
  vec3 t = abs(n.y) > 0.98 ? vec3(1.0, 0.0, 0.0) : normalize(vec3(-n.z, 0.0, n.x)), b = cross(t, n); vec2 m = vec2(dot(p, t), dot(p, b)), dx = vec2(dot(gDX, t), dot(gDX, b)), dy = vec2(dot(gDY, t), dot(gDY, b)), face = m;
  if (turn) { m = m.yx; dx = dx.yx; dy = dy.yx; vec3 q = t; t = b; b = q; }
  float s = 1.0 / TILE[L], l = float(L), dist = distance(cameraPosition, p); vec2 uv = m * s; dx *= s; dy *= s;
  float big = textureLod(uDetail, vec3(face * 0.021 + n.xz * 3.7, 1.0), 4.0).b; // slow noise over tens of metres: tone, and where the pattern shifts
  float k = big * 15.0, i = floor(k), f = fract(k), w = smoothstep(0.45, 0.55, f); vec2 o = shift(i, UNIT[L]);
  if (uRich > 0.5 && DEEP[L] > 0.0 && dist < 14.0) { vec3 v = normalize(cameraPosition - p); float h = pick(uAlb, uAlbHi, uv + (w < 0.5 ? o : shift(i + 1.0, UNIT[L])), dx, dy, l).a; uv += vec2(dot(v, t), dot(v, b)) / max(dot(v, n), 0.35) * (h - 0.6) * DEEP[L] * s * (1.0 - smoothstep(8.0, 14.0, dist)); } // joints and stones really recede
  bool near = dist < 42.0; if (!near) { if (w > 0.5) o = shift(i + 1.0, UNIT[L]); w = 0.0; }
  vec4 A, N = vec4(0.5, 0.5, 0.8, 0.92); if (!near) A = pick(uAlb, uAlbHi, uv, dx, dy, l); else if (w < 1.0) { A = pick(uAlb, uAlbHi, uv + o, dx, dy, l); N = pick(uNrm, uNrmHi, uv + o, dx, dy, l); }
  if (w > 0.0) { vec2 o2 = shift(i + 1.0, UNIT[L]); vec4 A2 = pick(uAlb, uAlbHi, uv + o2, dx, dy, l), N2 = pick(uNrm, uNrmHi, uv + o2, dx, dy, l); A = w < 1.0 ? mix(A, A2, w) : A2; N = w < 1.0 ? mix(N, N2, w) : N2; } // the repeat never lines up twice
  if (near) N = mix(N, vec4(0.5, 0.5, 0.8, 0.92), smoothstep(26.0, 42.0, dist)); // far walls skip the normal map; this hides the change
  Surf S; S.h = A.a; S.ao = N.a; S.rough = N.b; S.col = base * A.rgb * 2.0 * (1.0 + 0.30 * (big - 0.5)); vec2 g = N.xy * 2.0 - 1.0; S.n = normalize(n + (t * g.x + b * g.y) * 0.75);
  bool stone = L < 4 || L == 7; float up = abs(n.y), low = 1.0 - S.h;
  if (up < 0.5 && wear.z != 0.0) {
    float run = textureLod(uDetail, vec3(face * vec2(0.075, 0.045) + 0.31, 3.0), 1.0).b, sun = dot(n, uSunDir), wide = abs(wear.z);
    float drip = smoothstep(0.46, 0.66, run) * exp(-max(wear.y, 0.0) * 0.62) * smoothstep(0.5, 1.4, wide) * (0.55 + 0.9 * smoothstep(0.40, 0.60, big)); // rain carries dirt down from every edge
    float foot = (1.0 - smoothstep(0.05, 0.22 + 0.75 * run * big * 2.0, wear.x)) * step(-1.5, wear.x), damp = foot * smoothstep(0.25, -0.35, sun);
    if (stone) { S.col *= mix(vec3(1.0), vec3(0.66, 0.645, 0.62), drip * (0.28 + 0.30 * low)); S.col *= mix(vec3(1.0), vec3(0.66, 0.59, 0.50), foot * (0.45 + 0.5 * low)); S.col = mix(S.col, luma(S.col) * vec3(0.80, 1.05, 0.48), damp * (0.30 + 0.45 * low)); S.rough = min(1.0, S.rough + 0.1 * foot); }
    else if (L == 4) { S.col = mix(S.col, vec3(luma(S.col)) * vec3(1.12, 1.08, 1.02), 0.10 + 0.30 * smoothstep(0.42, 0.60, big) * smoothstep(-0.2, 0.7, sun)); S.col *= 1.0 - 0.30 * foot; } // sun bleaches wood grey
    else if (L == 5) S.col *= 1.0 - 0.05 * drip - 0.16 * foot;
    if (stone && wide > 1.6 && dist < 90.0) { // one-off marks: at most one per 2.7 m square, most squares have none
      vec2 q = face / 2.7 + vec2(n.x * 7.0, n.z * 5.0); q.x += 0.5 * mod(floor(q.y), 2.0); vec2 id = floor(q); float r = hash1(id + 11.0), z = hash1(id + 47.0);
      if (r < 0.34) { vec2 c = fract(q) - 0.5; if (z > 0.5) c.x = -c.x; float sc = 1.0 + 0.7 * hash1(id + 83.0); vec4 D = textureGrad(uAlb, vec3(clamp(c * sc + 0.5, 0.0, 1.0), 9.0), dx * TILE[L] / 2.7 * sc, dy * TILE[L] / 2.7 * sc);
        if (r < 0.10) { S.col *= 1.0 - 0.62 * D.r; S.ao *= 1.0 - 0.4 * D.r; }
        else if (r < 0.17) S.col = mix(S.col, S.col * (L == 3 ? vec3(0.80) : vec3(1.09, 1.085, 1.07)), min(D.a * 1.8, 1.0) * 0.75) * (1.0 - 0.28 * smoothstep(0.6, 0.95, D.a)); // a repair, slightly the wrong shade
        else if (r < 0.24) S.col = mix(S.col, S.col * vec3(0.92, 0.66, 0.46), D.g * 0.55);
        else S.col = mix(S.col, luma(S.col) * mix(vec3(1.22, 1.20, 1.0), vec3(1.25, 1.02, 0.48), step(0.6, z)), D.b * 0.55 * smoothstep(-0.6, 0.3, wear.x)); }
    }
  } else if (L == 6 || L == 8) { float pool = smoothstep(0.52, 0.60, big); S.col *= 1.0 - 0.17 * pool; if (L == 6) S.rough -= 0.25 * pool; else S.col = mix(S.col, luma(S.col) * vec3(0.85, 1.05, 0.55), 0.28 * low * smoothstep(0.1, -0.4, n.z)); } // water stands on flat roofs; moss likes the north slope
  return S;
}
vec3 lit(Surf s, vec3 n, vec3 p, int L, float shadow) { return light(s.col, n, s.n, shadow, s.ao) * mix(1.0, s.ao, 0.55) + gloss(s.n, p, s.rough, shadow) * SHINE[L] * s.ao; }`;

// Lawn tones that no mower evens out: dry stretches, greener hollows. The ground and the blades on it both use this, so they match.
export const TURF = /* glsl */`vec3 turf(vec3 g, vec2 p) {
  float a = textureLod(uDetail, vec3(p * 0.013 + 0.31, 1.0), 3.0).b, b = textureLod(uDetail, vec3(p.yx * 0.085, 1.0), 2.0).b, k = luma(g);
  g = mix(g, k * vec3(1.42, 1.02, 0.36), 0.42 * smoothstep(0.40, 0.60, a + 0.35 * (b - 0.42))); g = mix(g, k * vec3(0.62, 1.12, 0.34), 0.30 * smoothstep(0.40, 0.24, a)); return g * (0.84 + 0.38 * b); }`;

// Fog to the horizon colour: exponential distance fog plus analytic height fog, capped so far silhouettes survive.
// The fog colour is the sky's horizon colour in the view direction, so terrain melts into the sky dome (sky.js).
export const FOG = /* glsl */`
uniform vec3 uHorizon, uHorizonSun; uniform vec4 uFog; uniform float uFogDesat;
vec3 horizonColor(vec3 dir) {
  vec2 d = normalize(dir.xz + 1e-5), s = normalize(uSunDir.xz + 1e-5);
  return mix(uHorizon, uHorizonSun, pow(max(dot(d, s), 0.0), 4.0));
}
vec3 fog(vec3 col, vec3 wp) {
  vec3 v = wp - cameraPosition; float d = length(v), k = uFog.z;
  float fd = 1.0 - exp(-uFog.x * d);
  float hi = abs(v.y) > 0.01 ? (exp(-k * cameraPosition.y) - exp(-k * wp.y)) / (k * v.y) * d : exp(-k * cameraPosition.y) * d;
  float f = min(1.0 - (1.0 - fd) * exp(-uFog.y * max(hi, 0.0)), uFog.w);
  col = mix(col, vec3(dot(col, vec3(0.299, 0.587, 0.114))), uFogDesat * f);
  return mix(col, horizonColor(v / max(d, 1e-3)), f);
}`;

// One shared material for anything coloured per vertex (trees, the player, hand-built landmarks). Instanced meshes
// with instance colours multiply them in where the vertex attribute aTint says so. Share it: a new ShaderMaterial
// per object costs a program switch.
export function solidMaterial(defines = {}) {
  return new THREE.ShaderMaterial({
    defines, uniforms: { ...U },
    vertexColors: true,
    vertexShader: /* glsl */`
      varying vec3 vCol, vN, vWorld;
      #ifdef USE_INSTANCING_COLOR
      attribute float aTint; // how much the per-instance colour applies (trees: crown 1, trunk 0)
      #endif
      #ifdef LANDMARK
      attribute float aKind; varying float vKind; attribute vec4 aWear; varying vec4 vWear;
      #endif
      #ifdef HERO
      attribute float aSkin; varying float vSkin;
      #endif
      void main() {
        #ifdef HERO
        vSkin = aSkin;
        #endif
        #ifdef LANDMARK
        vKind = aKind; vWear = aWear;
        #endif
        mat4 m = modelMatrix;
        #ifdef USE_INSTANCING
        m = m * instanceMatrix;
        #endif
        vCol = color;
        #ifdef USE_INSTANCING_COLOR
        vCol *= mix(vec3(1.0), instanceColor, aTint);
        #endif
        vec4 wp = m * vec4(position, 1.0); vWorld = wp.xyz;
        vN = normalize(mat3(m) * normal);
        gl_Position = projectionMatrix * viewMatrix * wp;
      }`,
    fragmentShader: /* glsl */`${LIGHT}${FOG}${defines.HERO ? '' : WALL}
      varying vec3 vCol, vN, vWorld;
      #ifdef HERO
      varying float vSkin;
      #endif
      #ifdef LANDMARK
      // aKind: 0 plain, 1 rubble-aggregate concrete, 2 glass, 3 board-marked concrete, 4 upright ribs, 5 upright boards (landmarks/kit.js sets it)
      varying float vKind; varying vec4 vWear; uniform vec3 uSkyMid, uSkyTop;
      float cell(vec2 p) { p = fract(p * vec2(0.1031, 0.1130)); p += dot(p, p.yx + 33.33); return fract((p.x + p.y) * p.x); }
      float blot(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(cell(i), cell(i + vec2(1, 0)), f.x), mix(cell(i + vec2(0, 1)), cell(i + vec2(1, 1)), f.x), f.y); }
      vec3 surface(vec3 col, vec3 n) {
        if (vKind < 3.5 || abs(n.y) > (vKind > 3.5 ? 0.997 : 0.7) ) return col;
        vec2 uv = vec2(dot(vWorld.xz, normalize(vec2(-n.z, n.x) + 1e-5)), vWorld.y); float w = max(fwidth(uv.x), fwidth(uv.y));
        if (vKind > 4.5) { // concrete poured against rough upright planks about 18 cm wide, each its own tone, streaked by rain
          float k = uv.x / 0.18, far = 1.0 - smoothstep(0.05, 0.16, w), line = 1.0 - smoothstep(0.008, 0.008 + w, abs(fract(k) - 0.5) * 0.18);
          return col * (0.95 + 0.10 * mix(0.5, cell(vec2(floor(k + 0.5), 3.0)), far)) * (1.0 - 0.10 * line * far) * (0.94 + 0.10 * blot(uv * vec2(1.1, 0.16)));
        }
        if (vKind > 3.5) { // standing-seam metal or ribbed block: a thin dark line every 60 cm, each strip slightly its own tone
          float k = uv.x / 0.6, line = 1.0 - smoothstep(0.03, 0.03 + w + 0.01, abs(fract(k) - 0.5) * 0.6);
          return col * (0.94 + 0.12 * mix(0.5, cell(vec2(floor(k + 0.5), 7.0)), 1.0 - smoothstep(0.1, 0.4, w)) ) * (1.0 - 0.22 * line * (1.0 - smoothstep(0.03, 0.14, w))) * (0.97 + 0.06 * blot(uv * vec2(0.9, 0.35)));
        }
        return col;
      }
      #endif
      void main() {
        vec3 n = normalize(vN), c; float h, r;
        #ifdef HERO
        float sh = 1.0, ao = canopy(vWorld); vec3 b = bump(n, vWorld, 3.0, 2.2, 0.10, h, r);
        c = vSkin > 0.5 ? skin(vCol, n, sh) : light(vCol, n, b, sh, ao) + through(vCol, n, vWorld, 1.0, 0.10);
        c += vCol * uSunTint * 0.45 * rim(n, vWorld); // a bright sunny rim
        #else
        gDX = dFdx(vWorld); gDY = dFdy(vWorld); float sh = sunVis(vWorld, n);
        #ifdef LANDMARK
        if (abs(vKind - 2.0) < 0.5) c = glassy(vCol, n, vWorld, sh);
        else if (vWear.w > 9.5) { vec3 b = bump(n, vWorld, 0.0, 0.42, 0.05, h, r); c = light(surface(vCol, n), n, b, sh, 1.0) + gloss(b, vWorld, 0.45 + 0.3 * r, sh) * 0.3; } // frames, signs, plants: left clean
        else {
          int L = int(vWear.w + 0.5); bool up = vKind > 4.5; Surf s = wall(abs(vKind - 4.0) < 0.5 ? surface(vCol, n) : vCol, n, vWorld, L, vWear.xyz, up || (L == 4 && vWear.z < 0.0));
          if (abs(vKind - 4.0) < 0.5 && abs(n.y) < 0.997) { vec3 t = normalize(vec3(-n.z, 0.0, n.x)); float x = (fract(dot(vWorld, t) / 0.6) - 0.5) * 0.6; s.n = normalize(s.n + t * sign(x) * (1.0 - smoothstep(0.012, 0.035, abs(x))) * 0.6 * (1.0 - smoothstep(20.0, 45.0, distance(cameraPosition, vWorld)))); } // raised seams
          c = lit(s, n, vWorld, L, sh);
        }
        #else
        int L = vCol.r > vCol.b * 1.9 ? 3 : 0; c = lit(wall(vCol, n, vWorld, L, vec3(9.0, 9.0, 0.0), false), n, vWorld, L, sh); // walkways: brick or concrete
        #endif
        #endif
        gl_FragColor = vec4(fog(c, vWorld), 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Paint a geometry with one colour as a vertex attribute (so differently coloured parts can be merged into one mesh).
export function paint(geo, hex) {
  const c = new THREE.Color(hex), n = geo.attributes.position.count, a = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) a.set([c.r, c.g, c.b], i * 3);
  geo.setAttribute('color', new THREE.BufferAttribute(a, 3));
  return geo;
}
