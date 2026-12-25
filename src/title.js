// title.js: the title screen. The camera drifts slowly round one landmark after another until you press the button.
// To rename the game, change NAME here and the two places marked "NAME" in index.html.
export const NAME = 'Trent Sim';

// centre x, z, distance, height above the ground there, starting angle (degrees, 0 = camera due south), aim height
const STOPS = [
  { at: [-22, 34], r: 125, up: 27, from: 152, aim: 6 },       // Faryon Bridge and Bata Library
  { at: 'Champlain College', r: 120, up: 34, from: 95, aim: 8 },
  { at: 'Gzowski College', r: 135, up: 34, from: 40, aim: 9 },
  { at: 'Power House', r: 78, up: 15, from: 285, aim: 3 },
  { at: 'Environmental Science Centre', r: 90, up: 26, from: 240, aim: 7 },
  { at: 'Justin Chiu Stadium', r: 150, up: 40, from: 40, aim: 3 },
];
const HOLD = 11, FADE = .7, ARC = 22; // seconds per stop, seconds of fade, degrees travelled

export function createTitle({ camera, places, heightAt, onStart }) {
  const $ = id => document.getElementById(id), root = $('title'), veil = $('veil'), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const stops = STOPS.map(s => ({ ...s, at: typeof s.at === 'string' ? places.find(p => p.name === s.at)?.at : s.at })).filter(s => s.at);
  let t = 0, on = true;
  const go = () => { if (!on) return; on = false; root.classList.add('done'); root.inert = true; veil.style.opacity = 0; onStart(); };
  $('start').addEventListener('click', go);
  return {
    get on() { return on; }, start: go, stops, seek(i) { t = i * HOLD + HOLD / 2; },
    ready() { root.classList.add('ready'); $('start').disabled = false; $('start').focus({ preventScroll: true }); },
    update(dt) {
      if (!still) t += dt; const i = Math.floor(t / HOLD) % stops.length, k = t % HOLD, s = stops[i], a = (s.from + ARC * (k / HOLD - .5)) * Math.PI / 180, wide = camera.aspect > 1, r = s.r * (wide ? 1 : 1.25), g = heightAt(...s.at);
      veil.style.opacity = still ? 0 : Math.max(0, 1 - k / FADE, 1 - (HOLD - k) / FADE).toFixed(3);
      const sx = Math.sin(a), cz = Math.cos(a), x = s.at[0] + sx * r, z = s.at[1] + cz * r, y = Math.max(g, heightAt(x, z)) + s.up, side = wide ? .24 * r : 0; // keep the landmark clear of the words
      camera.position.set(x, y, z); camera.lookAt(s.at[0] - cz * side, g + s.aim - (wide ? .05 : .2) * r, s.at[1] + sx * side);
      const fov = wide ? 45 : 62; if (camera.fov !== fov) { camera.fov = fov; camera.updateProjectionMatrix(); }
    },
  };
}
