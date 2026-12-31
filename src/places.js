// places.js: the places people know by name. Used by the banner, the minimap and the full map.
// `ids` are map buildings; `at` + `r` is a spot with no building record. `tier` 1 is labelled first on the map.
// Clicking it on the map puts you at `go`, facing `look`: spots checked to be open ground that you can walk away from.
import { toPts, inside } from './geom.js';

const PLACES = [
  { name: 'Student Centre', bank: 'West Bank', tier: 1, ids: ['w713036564'], go: [-96, 160], look: [-97, 176] },
  { name: 'Bata Library', bank: 'West Bank', tier: 1, ids: ['w294800007'], go: [-60, 60], look: [-58, 90] },
  { name: 'Athletics Centre', bank: 'West Bank', tier: 1, ids: ['w77716286'], go: [-264, 332], look: [-258.3, 329.1] },
  { name: 'Wenjack Theatre', bank: 'East Bank', tier: 1, ids: ['w755551483'], go: [198, -68], look: [190, -52] },
  { name: 'Faryon Bridge', bank: 'Between the banks', tier: 1, deck: 'Faryon Bridge', go: [10.1, -1.9], look: [-7.7, 7.3] },
  { name: 'Otonabee College', bank: 'East Bank', tier: 2, ids: ['w755552779', 'w755552771'], go: [202, 38] },
  { name: 'Champlain College', bank: 'West Bank', tier: 2, ids: ['w755549710', 'w755549711', 'w1301079309'], go: [-104, -49], look: [-101, -43.8] },
  { name: 'Gzowski College', bank: 'East Bank', tier: 2, ids: ['w173715651'], go: [219, 122], look: [212.7, 120] },
  { name: 'Lady Eaton College', bank: 'West Bank', tier: 2, ids: ['w77716059', 'w1024957815', 'l-191_-42'], go: [-204, 55], look: [-204.5, 43.9] },
  { name: 'Science Complex', bank: 'East Bank', tier: 2, ids: ['w755551482'], go: [117, -82], look: [122.4, -78.5] },
  { name: 'DNA Building', bank: 'East Bank', tier: 2, ids: ['w173715451'], go: [358, 43], look: [369, 42.2] },
  { name: 'Life & Health Sciences', bank: 'East Bank', tier: 2, ids: ['w755552770'], go: [344, -126], look: [350.3, -120.8] },
  { name: 'Environmental Science Centre', bank: 'East Bank', tier: 3, ids: ['w755551488'], go: [104, -52], look: [98.9, -55.9] },
  { name: 'Chemical Sciences', bank: 'East Bank', tier: 3, ids: ['w755551487_2'], go: [123, 29], look: [122.4, 22.8] },
  { name: 'Justin Chiu Stadium', bank: 'West Bank', tier: 2, at: [-374, 364], r: 85, go: [-374, 385], look: [-354, 412] },
  { name: 'Nozhem Theatre', bank: 'East Bank', tier: 3, ids: ['w1227062622'], go: [74, 78], look: [80.2, 77.1] },
  { name: 'Benedict Gathering Place', bank: 'East Bank', tier: 3, ids: ['w173715653'], go: [111, 104], look: [121.7, 102.7] },
  { name: 'Great Hall', bank: 'West Bank', tier: 4, ids: ['w755549712'], go: [-84, -34], look: [-83.4, -27.5] },
  { name: 'Bell Tower', bank: 'West Bank', tier: 4, ids: ['w1301082907'], go: [-82, -78], look: [-87.5, -80.5] },
  { name: 'Blackburn Hall', bank: 'West Bank', tier: 3, ids: ['w77716615'], go: [-414, 506], look: [-417.3, 500.8] },
  { name: 'Alumni House', bank: 'West Bank', tier: 3, ids: ['w755549709'], go: [-112, -115], look: [-111.7, -121.5] },
  { name: 'Child Care Centre', bank: 'West Bank', tier: 3, ids: ['w176975287'], go: [-313, 226], look: [-322.7, 225.5] },
  { name: 'Camp Kawartha', bank: 'East Bank', tier: 3, ids: ['l358_657'], go: [364, 677], look: [358.9, 671.3] },
  { name: 'Rowing Club', bank: 'East Bank', tier: 3, ids: ['w173343686'], go: [-168, 596], look: [-158.3, 643.6] },
  { name: 'Archaeology Centre', bank: 'East Bank', tier: 3, ids: ['w173715572'], go: [284, 276], look: [283.2, 282] },
  { name: 'Crime Scene Facility', bank: 'East Bank', tier: 3, ids: ['w1301085427'], go: [322, -82], look: [316, -80.7] },
  { name: 'Mackenzie House', bank: 'East Bank', tier: 3, ids: ['w472431544'], go: [298, 407], look: [300.4, 399.9] },
  { name: 'GO Bus Stop', bank: 'East Bank', tier: 3, ids: ['l212_147'], go: [212, 134], look: [211.9, 141.9] },
  { name: 'Power House', bank: 'Nassau Mills dam', tier: 2, at: [-409.7, 682.3], r: 34, go: [-404, 712], look: [-405, 690] },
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
export function gapTo(p, x, z) { // metres from a place's walls, 0 inside
  let d = 1e9; for (const r of p.rings) { if (inside(r, x, z)) return 0; for (const q of r) for (let i = 0; i < q.length; i++) d = Math.min(d, toSeg(x, z, q[i], q[(i + 1) % q.length])); } return d;
}
export const areaAt = (data, x, z) => { const a = data.areas.find(q => q.name && q.k !== 'campus' && q.k !== 'water' && inside(q.rings.map(toPts), x, z)); return a?.name || 'Symons Campus'; };
