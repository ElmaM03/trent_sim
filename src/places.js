// places.js: the places people know by name. Used by the banner, the minimap and the full map.
// `ids` are map buildings; `at` + `r` is a spot with no building record. `tier` 1 is labelled first on the map.
import { toPts, inside } from './geom.js';

const PLACES = [
  { name: 'Student Centre', bank: 'West Bank', tier: 1, ids: ['w713036564'] },
  { name: 'Bata Library', bank: 'West Bank', tier: 1, ids: ['w294800007'] },
  { name: 'Athletics Centre', bank: 'West Bank', tier: 1, ids: ['w77716286'] },
  { name: 'Wenjack Theatre', bank: 'East Bank', tier: 1, ids: ['w755551483'] },
  { name: 'Faryon Bridge', bank: 'Between the banks', tier: 1, deck: 'Faryon Bridge' },
  { name: 'Otonabee College', bank: 'East Bank', tier: 2, ids: ['w755552779', 'w755552771'] },
  { name: 'Champlain College', bank: 'West Bank', tier: 2, ids: ['w755549710', 'w755549711', 'w1301079309'] },
  { name: 'Gzowski College', bank: 'East Bank', tier: 2, ids: ['w173715651'] },
  { name: 'Lady Eaton College', bank: 'West Bank', tier: 2, ids: ['w77716059', 'w1024957815', 'l-191_-42'] },
  { name: 'Science Complex', bank: 'East Bank', tier: 2, ids: ['w755551482'] },
  { name: 'DNA Building', bank: 'East Bank', tier: 2, ids: ['w173715451'] },
  { name: 'Life & Health Sciences', bank: 'East Bank', tier: 2, ids: ['w755552770'] },
  { name: 'Environmental Science Centre', bank: 'East Bank', tier: 3, ids: ['w755551488'] },
  { name: 'Chemical Sciences', bank: 'East Bank', tier: 3, ids: ['w755551487_2'] },
  { name: 'Justin Chiu Stadium', bank: 'West Bank', tier: 2, at: [-374, 364], r: 85 },
  { name: 'Nozhem Theatre', bank: 'East Bank', tier: 3, ids: ['w1227062622'] },
  { name: 'Benedict Gathering Place', bank: 'East Bank', tier: 3, ids: ['w173715653'] },
  { name: 'Great Hall', bank: 'West Bank', tier: 4, ids: ['w755549712'] },
  { name: 'Bell Tower', bank: 'West Bank', tier: 4, ids: ['w1301082907'] },
  { name: 'Blackburn Hall', bank: 'West Bank', tier: 3, ids: ['w77716615'] },
  { name: 'Alumni House', bank: 'West Bank', tier: 3, ids: ['w755549709'] },
  { name: 'Child Care Centre', bank: 'West Bank', tier: 3, ids: ['w176975287'] },
  { name: 'Camp Kawartha', bank: 'East Bank', tier: 3, ids: ['l358_657'] },
  { name: 'Rowing Club', bank: 'East Bank', tier: 3, ids: ['w173343686'] },
  { name: 'Archaeology Centre', bank: 'East Bank', tier: 3, ids: ['w173715572'] },
  { name: 'Crime Scene Facility', bank: 'East Bank', tier: 3, ids: ['w1301085427'] },
  { name: 'Mackenzie House', bank: 'East Bank', tier: 3, ids: ['w472431544'] },
  { name: 'GO Bus Stop', bank: 'East Bank', tier: 3, ids: ['l212_147'] },
  { name: 'Power House', bank: 'Nassau Mills dam', tier: 2, at: [-409.7, 682.3], r: 34 },
];
const NEAR = 12; // metres from a wall that still count as "at" a building

export function findPlaces(data) { // uses the surveyed outlines: landmarks swap theirs for collision shapes
  const byId = new Map(data.buildings.map(b => [b.id, b.rings.map(toPts)])), out = [];
  for (const p of PLACES) {
    let rings = (p.ids || []).map(id => byId.get(id)).filter(Boolean), line = null, at = p.at;
    if (p.deck) { const d = data.decks.find(q => q.name === p.deck); if (d) { line = []; for (let i = 0; i < d.p.length; i += 3) line.push([d.p[i], d.p[i + 2]]); at = line[line.length >> 1]; } }
    if (!at) { // middle of the biggest footprint
      if (!rings.length) { console.warn('place not found:', p.name); continue; }
      const box = r => { const x = r[0].map(q => q[0]), z = r[0].map(q => q[1]); return [Math.min(...x), Math.min(...z), Math.max(...x), Math.max(...z)]; };
      const b = rings.map(box).sort((a, c) => (c[2] - c[0]) * (c[3] - c[1]) - (a[2] - a[0]) * (a[3] - a[1]))[0]; at = [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2];
    }
    out.push({ ...p, at, rings, line });
  }
  return out;
}

const toSeg = (x, z, a, b) => { const dx = b[0] - a[0], dz = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (z - a[1]) * dz) / (dx * dx + dz * dz || 1))); return Math.hypot(x - a[0] - dx * t, z - a[1] - dz * t); };
export function placeAt(places, x, z) { // the closest named place you are standing at, or null
  let best = null, bd = 1;
  for (const p of places) {
    let d = 9; // 1 = the edge of the place
    if (p.r) d = Math.hypot(x - p.at[0], z - p.at[1]) / p.r;
    if (p.line) for (let i = 0; i + 1 < p.line.length; i++) d = Math.min(d, toSeg(x, z, p.line[i], p.line[i + 1]) / 4);
    for (const r of p.rings) { if (inside(r, x, z)) { d = 0; break; } for (const q of r) for (let i = 0; i < q.length; i++) d = Math.min(d, toSeg(x, z, q[i], q[(i + 1) % q.length]) / NEAR); }
    if (d < bd) { bd = d; best = p; }
  }
  return best;
}
export const areaAt = (data, x, z) => { const a = data.areas.find(q => q.name && q.k !== 'campus' && q.k !== 'water' && inside(q.rings.map(toPts), x, z)); return a?.name || 'Symons Campus'; };
