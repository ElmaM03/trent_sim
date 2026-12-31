// main.js: loads the baked campus, builds the world in stages, runs the loop.
import * as THREE from 'three';
import { makeHeightField, buildTerrain } from './terrain.js';
import { paintGround } from './ground.js';
import { buildBuildings } from './buildings.js';
import { buildTrees } from './trees.js';
import { buildDecks } from './decks.js';
import { buildSky } from './sky.js';
import { createPlayer } from './player.js';
import { buildGrass } from './grass.js';
import { createShadow } from './shadow.js';
import { installDebug } from './debug.js';
import { LANDMARKS, BRIDGES, buildLandmarks } from './landmarks/index.js';
import { findPlaces, placeAt, areaAt } from './places.js';
import { createMap } from './map.js';
import { createTitle } from './title.js';
import { U } from './look.js';
import { makeDetail, makeCanopy } from './surface.js';
import { createMaterials } from './materials.js';
import { createMirrors } from './reflect.js';
import { createPost } from './post.js';
import { createParticles } from './particles.js';
import { createCrowd } from './crowd.js';
import { createTalk } from './talk.js';
import { createRace } from './race.js';
import { createLate } from './late.js';
import { createPassport } from './passport.js';
import { STUDENTS } from './students.js';
import { createMascots, makeCrown, hintFrom, MASCOTS } from './mascots.js';

const $ = id => document.getElementById(id);
const bar = (p, text) => { $('bar').style.transform = `scaleX(${p})`; if (text) $('status').textContent = text; };
const tick = () => new Promise(r => setTimeout(r, 0));
const fail = msg => { $('status').textContent = msg; $('title').classList.remove('ready', 'done'); $('title').inert = false; $('title').classList.add('error'); throw new Error(msg); };
const touch = matchMedia('(pointer: coarse)').matches || navigator.maxTouchPoints > 1 && innerWidth < 900;
let got = 0;
const get = async (f, as) => { const r = await fetch(`data/${f}`).catch(() => null); if (!r?.ok) fail(`Could not load the campus (${f}). Check your connection and reload.`); const v = await r[as](); bar(.02 + .1 * ++got); return v; };

async function main() {
  const canvas = $('view'); if (touch) document.body.classList.add('touch');
  if (!canvas.getContext('webgl2')) fail('This needs WebGL 2. Try a recent Chrome, Firefox or Safari.');
  bar(.02, 'Loading the campus');
  const slow = setTimeout(() => bar(.6, 'Still building the campus'), 12000);
  const [data, pave, core, outer, trees16] = await Promise.all([get('world.json', 'json'), get('paving.png', 'blob').then(b => createImageBitmap(b, { premultiplyAlpha: 'none', colorSpaceConversion: 'none' })), ...['core', 'outer', 'trees'].map(n => get(n + '.bin', 'arrayBuffer').then(b => new Int16Array(b)))]);
  $('credit').textContent = data.credits.join(' · ');

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: touch, powerPreference: 'high-performance' });
  const scene = new THREE.Scene(), camera = new THREE.PerspectiveCamera(55, 1, .3, 9000);
  const shadow = createShadow(touch ? 1536 : 3072, touch ? 75 : 140);
  bar(.45, 'Shaping the ground'); await tick();
  const field = makeHeightField(data.core, core, data.flats, data.plazas), { heightAt } = field, ground = paintGround(data, field, trees16, pave, renderer, touch);
  makeDetail(renderer); const materials = createMaterials(renderer, touch); const canopyAt = makeCanopy(data, field, trees16, touch); renderer.info.autoReset = false; if (touch) U.uSoft.value = 0;
  const terrain = buildTerrain(field, ground, data.outer, outer), decks = buildDecks(data, heightAt, BRIDGES);
  bar(.6, 'Raising the buildings'); await tick();
  const buildings = buildBuildings(data, heightAt, new Set(Object.keys(LANDMARKS))), landmarks = buildLandmarks(buildings, heightAt, data, ground);
  bar(.8, 'Planting the trees'); await tick();
  const trees = buildTrees(trees16, data, heightAt, buildings, ground, landmarks.clear, decks.deckAt), sky = buildSky(renderer), grass = buildGrass(field, ground, touch); if (touch) { trees.range = 20; trees.reach = 60; }
  const player = createPlayer({ camera, dom: canvas, heightAt, deckAt: decks.deckAt, under: decks.under, hem: decks.hem, railed: decks.railed, isWater: ground.isWater, trunks: trees.trunks, field, buildings });
  scene.add(terrain.group, decks.mesh, buildings.group, landmarks.group, trees.group, sky.mesh, player.rig, grass.mesh);
  const mascots = createMascots({ player, small: touch }); scene.add(mascots.group);
  const crowd = createCrowd({ data, player, heightAt, small: touch, guests: mascots.list }), bits = createParticles({ grass, canopyAt, ground, small: touch }), post = createPost(renderer, touch); scene.add(crowd.mesh, bits.group);
  const mirrors = createMirrors({ renderer, scene, field, ground, heightAt, trees, small: touch });
  terrain.group.traverse(o => { o.renderOrder = 1; }); sky.mesh.renderOrder = 2; // ground and sky go last, so nothing hidden behind a wall or a blade of grass is ever shaded
  // Nearest first, so what stands behind a wall is never shaded. The big models all sit at the origin, so go by the near side of each one's bounds.
  const ball = new THREE.Sphere(), reach = new Map(); let eye = camera.position; renderer.setOpaqueSort((a, b) => a.groupOrder - b.groupOrder || a.renderOrder - b.renderOrder || near(a.object) - near(b.object) || a.id - b.id);
  const near = o => { let d = reach.get(o); if (d === undefined) { const s = o.boundingSphere || (o.geometry.boundingSphere || (o.geometry.computeBoundingSphere(), o.geometry.boundingSphere)); d = Math.max(0, ball.copy(s).applyMatrix4(o.matrixWorld).distanceToPoint(eye)); reach.set(o, d); } return d; };
  scene.updateMatrixWorld(true); for (const o of [terrain.group, decks.mesh, buildings.group, landmarks.group, trees.group, grass.mesh]) o.updateMatrixWorld = () => {}; // none of these ever move
  const hide = [terrain.group, sky.mesh, player.rig, grass.mesh, crowd.mesh, bits.group, mascots.group];
  const home = data.decks.find(d => d.name === 'Faryon Bridge')?.p; // start on the bridge between the two banks
  player.go(home ? home[66] : 0, home ? home[68] : 0); player.look(2.05, -.12); player.state.yaw = 2.05; // on the east half, looking along the bridge to the West Bank and Bata Library

  // ---- names: the label under the minimap always says where you are; the banner greets you once at each new place
  const places = findPlaces(data), seen = new Map(); let nameAt = 0, bannerOff = 0;
  const name = t => {
    if (bannerOff && t > bannerOff) { bannerOff = 0; $('banner').classList.remove('on'); }
    if (t - nameAt < 250 || late.quiet) return; nameAt = t; const { x, z } = player.pos, p = placeAt(places, x, z), s = p?.name || areaAt(data, x, z);
    if ($('where').textContent !== s) $('where').textContent = s;
    if (p) { if (!passport.visit(p) && t - (seen.get(p) ?? -1e9) > 90000) banner(p.name, p.bank); seen.set(p, t); }
  };
  const banner = (a, b) => { $('banner').firstElementChild.textContent = a; $('banner').lastElementChild.textContent = b; $('banner').classList.add('on'); bannerOff = performance.now() + 3600; };
  const rower = STUDENTS.find(s => s.name === 'Wren').at, host = STUDENTS.find(s => s.name === 'Remy').at, freeze = on => { player.pause(on); if (on) document.exitPointerLock?.(); else canvas.focus({ preventScroll: true }); };
  const passport = createPassport({ places, people: STUDENTS.map(s => s.name), mascots: MASCOTS, banner, onAll: () => player.wear('#e3b23c'), onMascots: () => player.crown(makeCrown()), onToggle: freeze });
  const map = createMap({ data, field, trees: trees16, pave, places, player, small: touch, games: [{ name: 'Rowing race', bank: 'Talk to Wren to start', at: rower, icon: 'oars', go: [rower[0] + 1.6, rower[1] - 1.4] }, { name: 'Late for Class', bank: 'Talk to Remy to start', at: host, icon: 'bell', go: [host[0] - .8, host[1] - 1.7] }], onToggle: freeze, onGo: p => { if (race.on) return; if (late.on) { map.show(false); banner('No teleporting to class', 'You have to run for it'); return; } const v = $('veil'), to = p.go || p.at, yaw = Math.atan2(to[0] - (p.look || p.at)[0], to[1] - (p.look || p.at)[1]); // a click on the map takes you there
    v.style.transition = 'none'; v.style.opacity = 1; map.show(false); player.go(...to); player.look(yaw, -.1); player.state.yaw = yaw; banner(p.name, p.bank); setTimeout(() => { v.style.transition = 'opacity .5s'; v.style.opacity = 0; setTimeout(() => { v.style.transition = ''; }, 520); }, 160); } });
  const race = createRace({ scene, camera, player, canvas, heightAt, isWater: ground.isWater, home: [rower[0] + 1.6, rower[1] - 1.4], onStamp: k => passport.give(k) }); hide.push(race.group);
  const late = createLate({ scene, player, crowd, places, small: touch, canvas, banner, away: () => race.riding, can: () => !title.on && !race.on, clear: () => { map.show(false); passport.show(false); talk.end(); if (document.activeElement !== canvas) canvas.focus({ preventScroll: true }); } }); hide.push(late.fx.group);
  const title = createTitle({ camera, places, heightAt, onStart: () => { document.body.classList.add('playing'); player.pause(false); late.start(); canvas.focus({ preventScroll: true }); setTimeout(() => $('hint').classList.add('gone'), 14000); const room = new URLSearchParams(location.search).get('row'); if (/^[a-z2-9]{6}$/.test(room || '')) race.online(room); } }); // ?row=... is a friend's invitation
  const talk = createTalk({ crowd, player, canvas, busy: () => title.on || map.open || passport.open || race.on || late.on || !!player.state.fly, acts: { class: () => late.open(), row: l => race.solo(l), online: () => race.online(), invite: () => race.invite() }, onMeet: p => { if (!p.guest) passport.met(p.name); }, onEnd: p => { if (p.guest) passport.catch(p.who); }, hint: n => hintFrom(n, passport.found) });
  for (const p of mascots.list) p.met = passport.found(p.id);
  player.pause(true); player.update(0);
  addEventListener('keydown', e => { if (title.on || talk.on || race.on || e.repeat || e.metaKey || e.ctrlKey) return; if (e.code === 'KeyM' && !passport.open) map.show(!map.open); else if (e.code === 'KeyP' && !map.open && !late.on) passport.show(!passport.open); else if (e.code === 'Escape') { map.show(false); passport.show(false); } });
  let sharp = 1; const resize = () => {
    const w = innerWidth || 1280, h = innerHeight || 800, cap = (touch ? 1.6e6 : 2.5e6) * sharp;
    renderer.setPixelRatio(Math.min(devicePixelRatio, 2, Math.sqrt(cap / (w * h)))); renderer.setSize(w, h); camera.aspect = w / h; camera.updateProjectionMatrix();
  };
  addEventListener('resize', resize); resize();
  canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); $('title').inert = false; $('title').classList.remove('ready', 'done'); $('title').classList.add('error'); $('status').textContent = 'The graphics stopped. Reload the page to continue.'; });

  const spot = { x: 0, z: 0 };
  const frame = dt => {
    renderer.info.reset(); reach.clear(); materials.step(dt); // one thin strip of the sharp textures a frame, then a slow fade
    if (title.on) title.update(dt); else if (race.riding) race.update(dt); else player.update(dt);
    const fc = window.toolkit?.freeCam; if (fc) { if (fc.fov) { camera.fov = fc.fov; camera.updateProjectionMatrix(); } camera.position.set(...fc.pos); camera.lookAt(...fc.at); }
    sky.update(camera.position); const now = performance.now() / 1000 % 3600; terrain.update(now); grass.update(player.pos, now); trees.time.value = now;
    if (title.on || window.toolkit?.freeCam) { spot.x = camera.position.x; spot.z = camera.position.z; } else { spot.x = player.pos.x; spot.z = player.pos.z; }
    camera.updateMatrixWorld(); late.update(dt, !title.on); crowd.update(dt, camera, spot, !title.on && !race.on); mascots.update(spot, crowd.talking); talk.update(); bits.update(camera.position, player, now, !title.on);
    shadow.update(renderer, scene, camera, hide, trees); mirrors.update(camera, [grass.mesh, bits.group]); trees.update(camera.position); if (!title.on) { if (!race.on && !late.on) name(performance.now()); else if (late.on && bannerOff && performance.now() > bannerOff) { bannerOff = 0; $('banner').classList.remove('on'); } map.draw(late.on && late.T >= 0 ? late.target : null); }
    const st = player.state; post.u.uKeep.value = st.fly ? 1.35 : .75; post.render(scene, camera, title.on ? 0 : race.riding ? race.rush : st.fly ? Math.min(1.7, st.fly.v.length() / 16) : !st.paused && st.sprint && st.moving ? 1 : 0, dt, race.riding && race.me);
  };
  // If the computer cannot keep up, step down: a little sharpness, then the costliest effects, one at a time. If none of it helps,
  // the browser itself is holding the frame rate down (battery saver, say), so put everything back.
  const soft0 = U.uSoft.value, q0 = post.quality, steps0 = post.u.uSteps.value; let laggy = 0, count = 0, stage = 0, before = 0, sum = 0;
  const STEPS = [() => { sharp = .75; resize(); }, () => { post.quality = Math.min(q0, 1); post.u.uSteps.value = 6; U.uSoft.value = 0; }, () => { mirrors.enabled = false; }, () => { post.quality = 0; sharp = .6; resize(); }];
  const relax = ms => { if (document.hidden || ms > 400 || materials.progress < 1) return; // drawing the textures is passing work, not a slow computer
    count++; sum += ms; if (ms > 22) laggy++; if (count < 180 && sum < 4000) return;
    const mean = sum / count, share = laggy / count; count = laggy = sum = 0; if (stage < 0 || !stage++) return; // the first few seconds are loading
    if (share < .3) { stage = Math.max(1, stage - 1); return; } if (!before) before = mean;
    if (stage - 2 < STEPS.length) STEPS[stage - 2](); else { if (mean > before * .9) { sharp = 1; resize(); post.quality = q0; post.u.uSteps.value = steps0; U.uSoft.value = soft0; mirrors.enabled = true; } stage = -1; } };
  const info = { buildings: buildings.stats, landmarks: landmarks.stats, trees: trees.stats };
  installDebug({ renderer, frame, player, heightAt, info }); Object.assign(window.toolkit, { title, map, places, crowd, mascots, talk, race, late, passport, post, mirrors, materials, U }); console.info('built', info);
  let last = performance.now(); renderer.setAnimationLoop(t => { frame(Math.min(.1, Math.max(0, t - last) / 1000)); relax(t - last); last = t; });
  clearTimeout(slow); bar(1, ''); title.ready(); if (new URLSearchParams(location.search).has('play')) title.start(); // ?play skips the title while testing
}
main().catch(e => { console.error(e); if (!$('title').classList.contains('error')) fail(`Something went wrong: ${e.message}`); });
