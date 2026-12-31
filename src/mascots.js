// mascots.js: the college mascots hiding around campus. Six to find, with hints from anyone you ask, and one who is not on any list.
// Looks follow photos on Trent's college pages, redrawn as simple shapes without crests or logos. What they say is invented.
// at: [x, z], y: roughly the height of the floor there. face: degrees, 0 = north, 90 = east. HINTS: vague first, then clear.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { boatMaterial, part } from './boat.js';

export const MASCOTS = [
  { id: 'ottie', name: 'Ottie the Otter', college: 'Otonabee College', at: [-42, 29], y: 2, face: 60, hi: 'You found me! I was being so quiet. Otters are famously bad at quiet.', again: 'Back for more river gossip?', talk: [
    ['Why under a bridge?', 'Shade, a river view, and I can hear everybody\'s conversations. You would not believe what people say on this bridge.', [['Like what?', 'I am an otter of honour. But somebody up there owes Maya a coffee.'], ['Nice spot.', 'You otter stay a while.']]],
    ['Do you live at Otonabee?', 'The college, the river, and the name. I have committed to the theme.'],
    ['Got you!', 'Fair and square. Tell the others I put up a fight.']] },
  { id: 'bamm', name: 'BAMM', college: 'Peter Gzowski College', at: [150, 236], y: 6, face: 350, hi: 'Impossible. I was standing completely still. I was basically a tree.', again: 'Still a tree. Keep walking.', talk: [
    ['Your antlers stick out.', 'Those are branches. Seasonal ones.', [['Sure they are.', 'Thank you for respecting my process.'], ['They look great.', 'You are my favourite person who has ever found me.']]],
    ['What does BAMM stand for?', 'It is a well-kept secret. Find a Gzowski alum and ask very nicely.'],
    ['Do you like it here?', 'I moved in as a yearling in 2004 and I never left. So, yes.']] },
  { id: 'toad', name: 'Dr. Toad, PhD', college: 'Lady Eaton College', at: [97, -28], y: 3, face: 20, hi: 'Ah, a visitor. You may call me Doctor. I did not spend all those years in a pond to be called Mister.', again: 'Office hours are whenever you can find me.', talk: [
    ['What is your PhD in?', 'Sitting still near vegetables. My thesis was four hundred pages. Most of them were damp.', [['Impressive.', 'My supervisor said "ribbit". I took that as a pass.'], ['Is that a real field?', 'It is a real garden. A field is much bigger.']]],
    ['Why hide here?', 'A garden, a glasshouse, and a steady supply of flies. This is what we call a research grant.'],
    ['Beware the Toad?', 'You have heard of me. Good. Beware responsibly.']] },
  { id: 'box', name: 'The Happy Box', college: 'Catharine Parr Traill College', at: [299, 288], y: 8, face: 40, hi: 'Hello! I am a box! I am so happy you looked behind the building!', again: 'You came back! I am even happier! I did not know I could be!', talk: [
    ['Why are you so happy?', 'I was made this way. Somebody drew a smile on me in the eighties and I decided to agree with it.', [['That is lovely.', 'You are lovely! Everyone is! Some people are also boxes!'], ['Do you ever get sad?', 'Only when somebody says "recycling".']]],
    ['What do you study?', 'Quadrilateral Studies, with a minor in Thinking Outside of the Box. It is a very hard minor for me.'],
    ['Did they dig you up?', 'The archaeologists? They tried to label me. I said I already have a label. It is happy.']] },
  { id: 'tucker', name: 'Tucker the Squirrel', college: 'Catharine Parr Traill College', at: [-103.2, -112.6], y: 2, face: 95, hi: 'Shh! Get down! You are standing on my acorns. Not those ones. The secret ones.', again: 'If you have come about the acorns, there are no acorns.', talk: [
    ['How many have you buried?', 'Four hundred and twelve. I know where nine of them are.', [['What about the rest?', 'We call those trees.'], ['Try a map.', 'I had a map. I buried it.']]],
    ['Are you the official mascot?', 'Unofficial. The box is official. I am the cuddly one. We have an understanding.'],
    ['Your secret is safe.', 'Good. Because now I have to move all of them.']] },
  { id: 'pax', name: 'Pax', college: 'Champlain College', at: [-341.1, 410.6], y: 6.6, face: 338, hi: 'HA! You climbed all the way up! Respect. Everyone else just waves at me from the track.', again: 'My loyal subject returns. Fist up!', talk: [
    ['Nice crown.', 'It came with the job. Fearless leader. Mostly fearless. I do not love geese.', [['Nobody does.', 'Finally, somebody honest.'], ['Can I have one?', 'Find all six of us, and I will see what I can do.']]],
    ['Why the top row?', 'You can see the whole field, and nobody asks to share your hamburger.'],
    ['What are you studying?', 'Ecological Restoration. I plant trees. Then I sit under them.']] },
  { id: 'finn', name: 'Finn the Fox', college: 'Trent Durham GTA', secret: true, at: [-402, 667.5], y: 0, face: 30, hi: 'Oh no. You did not see me. I\'m not supposed to be here.', again: 'Still not here. You are talking to a power station.', talk: [
    ['Where should you be?', 'Durham. It is about an hour and a half that way. I got on the wrong GO bus and I was too proud to say anything.', [['Want help getting back?', 'No, no. The leaves are really good up here. Do not tell Durham I said that.'], ['Your secret is safe.', 'You are a good one. If anybody asks, I was a very orange tree.']]],
    ['Are you on the list?', 'What list? There is a list? Am I on it? No? Good. Keep it that way.'],
    ['I saw nothing.', 'Exactly. There was never a fox. Nice toque, by the way.']] },
];

// Who points you at whom. Ask again to narrow it down (CLEAR). Nobody knows about anyone who is not in here.
const HINTS = {
  Wren: ['ottie', 'I saw something swim upstream this morning, wearing shorts. It got out by the big bridge.'], Maya: ['ottie', 'Funny thing. Whenever I stop on this bridge, I hear giggling. From underneath.'],
  Noor: ['bamm', 'There is a tree south of Gzowski that says hello. I do not think it is a tree.'], Jordan: ['bamm', 'I have been staring at those woods past the bus stop. One of the branches is wearing a T-shirt.'],
  Lucas: ['toad', 'Somebody with a doctorate has been marking essays near the glasshouse. The essays are all wet.'], Sam: ['toad', 'I asked for directions in the Environmental Sciences garden and got a lecture. From someone very green.'],
  Hana: ['tucker', 'I was photographing the two pines by Alumni House, and something small threw an acorn at me.'], Eli: ['tucker', 'Somebody has been digging in Champlain\'s raised garden. Very small shovel. Possibly paws.'],
  Marcus: ['pax', 'I heard cheering at the stadium. There was no game. It was one person, and he had a crown on.'], Theo: ['pax', 'I tried to write by the track. Somebody huge in the top row kept yelling "Fist up!"'],
  Aiyana: ['box', 'A parcel went past my window. On foot. It was heading for the Archaeology Centre.'], Priya: ['box', 'My group ordered supplies, and the box walked away. It was smiling. It went to see the archaeologists.'],
};
const CLEAR = {
  ottie: 'Go to the Bata Library end of Faryon Bridge, get down to the riverbank, and look right underneath.', bamm: 'Walk into the trees south of Gzowski College, about eighty metres past the building. Look for antlers.', toad: 'Look in the garden between the two wings of Environmental Sciences, close to the little glasshouse.',
  tucker: 'By Alumni House, next to Champlain, there is a raised garden with two pines in it. Look low. She is tiny.', pax: 'Justin Chiu Stadium, on the West Bank. Climb the grandstand to the very top row.', box: 'It is on the East Bank, on the hill past Gzowski. Go right around the back of the Archaeology Centre.',
};
const VAGUE = {
  ottie: 'I heard splashing by the river, near the big bridge.', bamm: 'The woods south of Gzowski have a very handsome tree in them today.', toad: 'Something croaked at me near Environmental Sciences. It sounded educated.', tucker: 'Keep an eye on the pines near Alumni House. Something is up there. Or down there.', pax: 'You can hear chest-thumping from the stadium, if the wind is right.', box: 'The archaeologists found a box. Then it found somewhere to hide.' };

const ball = (r, x, y, z, a = 1, b = 1, c = 1, n = 14) => new THREE.SphereGeometry(r, n, Math.round(n * .7)).scale(a, b, c).translate(x, y, z), cap = (r, h, x, y, z) => new THREE.CapsuleGeometry(r, h, 4, 12).translate(x, y, z), cyl = (a, b, h, x, y, z, n = 14) => new THREE.CylinderGeometry(a, b, h, n).translate(x, y, z), box = (w, h, d, x, y, z) => new THREE.BoxGeometry(w, h, d).translate(x, y, z), cone = (r, h, x, y, z, n = 10) => new THREE.ConeGeometry(r, h, n).translate(x, y, z);
const smile = (R, r, x, y, z, arc = 2.2) => new THREE.TorusGeometry(R, r, 6, 16, arc).rotateZ(-Math.PI / 2 - arc / 2).translate(x, y, z);
const eyes = (P, x, y, z, r, col = '#231c18', white = 1) => { for (const s of [-1, 1]) { if (white) P(ball(r, s * x, y, z, .85, 1.15, .55), '#fdfbf4'); P(ball(r * (white ? .52 : 1), s * x * .94, y - r * .05, z - r * (white ? .36 : 0), .9, 1.15, .6), col); } };
const crown = (r, h, x, y, z) => { const o = [cyl(r, r * .94, h * .5, x, y, z, 16)]; for (let i = 0; i < 6; i++) { const a = i / 6 * 6.283; o.push(cone(r * .34, h * .8, x + Math.cos(a) * r * .8, y + h * .55, z + Math.sin(a) * r * .8, 4)); } return o; };
export const makeCrown = () => new THREE.Mesh(mergeGeometries(crown(.15, .15, 0, 1.79, .008).map(g => part(g, '#e3b23c'))), boatMaterial());

// Each builder fills body, head (turns towards you, pivots at `neck`) and arm (the right one, waves; pivots at `sh`). All face -z.
const BUILD = {
  pax({ body: B, head: H, arm: A }) { const k = '#25262a', g = '#3a3c42';
    B(ball(.46, 0, 1.18, 0, 1.15, .95, .8), k); B(ball(.4, 0, .82, 0, 1.05, .9, .85), k); B(ball(.32, 0, 1.25, -.2, 1.1, .7, .65, 20), g); for (const s of [-1, 1]) { B(cap(.19, .3, s * .24, .38, 0), k); B(ball(.2, s * .25, .1, -.08, .9, .55, 1.4), k); B(ball(.24, s * .5, 1.36, 0), k); } B(cap(.15, .45, -.64, 1.02, -.04).rotateZ(0), k); B(ball(.17, -.65, .66, -.06), g);
    H(ball(.3, 0, .26, 0, .95, 1.1, 1), k); H(ball(.16, 0, .56, .03, .8, 1, 1.1), k); H(ball(.23, 0, .13, -.15, 1.05, .72, .85), g); H(box(.44, .08, .12, 0, .33, -.23), k); eyes(H, .1, .27, -.265, .042, '#8b5a2b'); for (const s of [-1, 1]) { H(ball(.022, s * .045, .2, -.335), k); H(ball(.075, s * .29, .27, .02, .5, 1, .9), g); } H(ball(.13, 0, .085, -.27, 1.25, .5, .55), '#f7f4ea'); H(box(.28, .012, .02, 0, .085, -.338), '#55565a'); for (const c of crown(.15, .16, 0, .7, .03)) H(c, '#e3b23c');
    A(cap(.15, .42, 0, .3, 0), k); A(cap(.14, .36, 0, .78, 0), k); A(ball(.19, 0, 1.08, 0), g); return { neck: [0, 1.52, -.06], sh: [.52, 1.38, 0], rest: -.35, swing: .12, r: .8 }; },
  bamm({ body: B, head: H, arm: A }) { const b = '#7c4a2a', m = '#a66f45', d = '#2c2320', t = '#f1efe8';
    B(cyl(.27, .36, .62, 0, 1.12, 0, 20).scale(1, 1, .9), t); B(ball(.28, 0, 1.4, 0, 1, .6, .85), t); B(ball(.33, 0, .78, 0, 1, .55, .85), b); B(box(.2, .11, .02, -.02, 1.22, -.284), '#c8452a'); for (const s of [-1, 1]) { B(cap(.14, .42, s * .17, .42, 0), b); B(ball(.16, s * .17, .09, -.07, .95, .6, 1.45), d); } B(cap(.115, .1, -.33, 1.32, 0).rotateZ(0), t); B(cap(.1, .5, -.38, 1.04, -.02), b); B(ball(.13, -.39, .7, -.04), b); B(ball(.08, 0, .95, .3), b);
    H(ball(.27, 0, .3, 0, .95, 1.1, .95), b); H(ball(.24, 0, .14, -.24, 1.12, .85, 1.05), m); for (const s of [-1, 1]) { H(ball(.035, s * .1, .22, -.47, .8, 1.2, .5), d); H(ball(.1, s * .33, .42, .04, 1.4, .55, .5), b); } H(smile(.16, .012, 0, .16, -.47, 1.6), d); eyes(H, .1, .43, -.2, .085); H(ball(.1, 0, .6, -.02, 1.2, .8, 1), '#5e3720');
    for (const s of [-1, 1]) { const R = g => g.rotateZ(-s * .38).translate(s * .2, .52, .02); H(R(cap(.045, .3, 0, .14, 0)), d); H(R(ball(.26, s * .16, .46, 0, 1.15, .85, .26)), d); for (const [x, y] of [[-.03, .64], [.13, .7], [.3, .66], [.42, .54]]) H(R(ball(.085, s * x, y, 0, .9, 1.25, .45)), d); }
    A(cap(.115, .1, 0, .06, 0), t); A(cap(.1, .5, 0, .36, 0), b); A(ball(.13, 0, .72, 0), b); return { neck: [0, 1.5, -.02], sh: [.29, 1.38, 0], rest: -2.7, swing: .05, r: .6 }; },
  toad({ body: B, head: H, arm: A }) { const g = '#7cc534', l = '#a6dc5a', d = '#4f8f22', u = '#2a62b8';
    B(cyl(.26, .46, .8, 0, .82, 0, 18), u); B(ball(.28, 0, 1.2, 0, 1, .7, .85), u); B(cyl(.47, .47, .05, 0, .42, 0, 18), '#f0c33c'); for (const s of [-1, 1]) { B(cap(.11, .22, s * .18, .24, 0), g); B(ball(.17, s * .2, .07, -.12, 1.1, .4, 1.6), g); } B(cap(.1, .4, -.36, 1.02, -.02), g); for (const k of [-1, 0, 1]) B(ball(.055, -.37 + k * .07, .7, -.06, .8, 1.5, .8), l);
    H(ball(.36, 0, .24, 0, 1.12, .86, .95), g); H(ball(.3, 0, .1, -.13, 1.15, .55, .9), l); for (const s of [-1, 1]) H(ball(.15, s * .16, .47, -.1), g); eyes(H, .155, .48, -.2, .12); H(smile(.25, .016, 0, .28, -.37, 1.9), d); for (const [x, y, z] of [[.3, .36, .12], [-.27, .42, .16], [.1, .5, .24], [-.36, .24, .06]]) H(ball(.045, x, y, z), d);
    H(cyl(.17, .18, .1, 0, .6, .05, 16), '#2b2a30'); H(box(.5, .03, .5, 0, .66, .05), '#2b2a30'); H(box(.012, .2, .012, .22, .57, -.17), '#e3b23c'); H(ball(.03, .22, .47, -.17), '#e3b23c');
    A(cap(.1, .4, 0, .24, 0), g); for (const k of [-1, 0, 1]) A(ball(.055, k * .07, .56, 0, .8, 1.5, .8), l); return { neck: [0, 1.32, 0], sh: [.3, 1.22, 0], rest: -.7, swing: .3, r: .6 }; },
  box({ body: B, head: H, arm: A }) { const g = '#1f7d4b', d = '#17623a', k = '#14201a', r = '#d8c39a';
    H(box(.86, 1.24, .62, 0, .62, 0), g); for (const y of [.3, .94]) H(box(.865, .012, .625, 0, y, 0), d); H(box(.012, 1.24, .004, 0, .62, -.311), d); for (const s of [-1, 1]) { H(box(.3, .02, .62, 0, 0, 0).rotateZ(s * .75).translate(s * .53, 1.3, 0), '#2a9159'); H(ball(.052, s * .15, .82, -.312, .75, 1.35, .2), k); H(cap(.016, .3, s * .3, 1.36, -.2), r); } H(smile(.21, .018, 0, .68, -.314, 2.3), k); H(box(.84, .01, .6, 0, 1.2, 0), '#0f3d25');
    for (const s of [-1, 1]) { B(cap(.05, .14, s * .2, .15, 0), k); B(ball(.095, s * .2, .06, -.05, 1, .6, 1.5), '#c8452a'); } B(cap(.035, .3, -.52, .72, -.02).rotateZ(0), k); B(ball(.075, -.52, .5, -.02), '#fdfbf4');
    A(cap(.035, .32, 0, .18, 0), k); A(ball(.075, 0, .4, 0), '#fdfbf4'); return { neck: [0, .26, 0], sh: [.44, .95, 0], rest: -.6, swing: .5, r: .65, sway: .05 }; },
  tucker({ body: B, head: H, arm: A }) { const g = '#8d8c94', w = '#f3f0ea', t = '#5a5b64';
    B(ball(.27, 0, .46, 0, .95, 1.2, .9), g); B(ball(.2, 0, .42, -.1, .9, 1.25, .8), w); for (const s of [-1, 1]) { B(ball(.17, s * .19, .2, -.02, .8, 1.1, 1.2), g); B(ball(.1, s * .19, .06, -.2, .9, .55, 1.7), g); } B(cap(.06, .16, -.17, .58, -.2).rotateX(0), g); B(ball(.065, -.13, .5, -.27), g);
    B(cone(.24, .26, 0, .64, -.13, 4).rotateX(0), '#fbfaf5'); for (const [y, z, r, c] of [[.24, .3, .15, t], [.46, .42, .2, t], [.72, .45, .23, '#6b6c75'], [.98, .4, .22, t], [1.18, .28, .17, '#7b7c85'], [1.24, .14, .11, w]]) B(ball(r, 0, y, z, .85, 1.1, .9), c);
    H(ball(.21, 0, .16, 0, .95, .95, 1.05), g); H(ball(.12, 0, .09, -.16, .95, .8, 1), w); H(ball(.03, 0, .14, -.28), '#2b2420'); eyes(H, .13, .2, -.135, .035, '#17120f', 0); for (const s of [-1, 1]) { H(ball(.07, s * .13, .36, .03, .75, 1.3, .5), g); H(ball(.045, s * .13, .36, 0, .75, 1.2, .4), '#d9a9a0'); } H(box(.05, .05, .02, 0, .015, -.255), w);
    A(cap(.055, .15, 0, .09, 0), g); A(ball(.07, 0, .24, 0), g); A(ball(.06, 0, .33, 0, 1, 1.2, 1), '#a86b32'); A(ball(.066, 0, .37, 0, 1, .55, 1), '#6d4320'); return { neck: [0, .78, -.03], sh: [.19, .62, -.08], rest: -.35, swing: .25, r: .4, sway: .04, size: .62 }; },
  ottie({ body: B, head: H, arm: A }) { const b = '#8b5a34', t = '#dcb98e', u = '#2a3a9e', y = '#ecb32f';
    B(cap(.27, .5, 0, 1.12, 0), b); B(ball(.2, 0, 1.17, -.155, 1.02, 1.6, .75, 20), t); B(cyl(.3, .33, .3, 0, .76, 0, 16), u); B(cyl(.305, .305, .07, 0, .92, 0, 16), y); for (const s of [-1, 1]) { B(cyl(.165, .185, .24, s * .16, .54, 0, 12), u); B(cap(.11, .26, s * .16, .3, 0), b); B(ball(.15, s * .17, .08, -.08, 1, .55, 1.6), b); }
    for (const [yy, z, r] of [[.62, .32, .14], [.42, .46, .13], [.24, .62, .11], [.13, .8, .09], [.1, .97, .065]]) B(ball(r, 0, yy, z, .9, .9, 1.4), b); B(cap(.095, .5, -.52, 1.38, 0).translate(.52, -1.38, 0).rotateZ(1.25).translate(-.5, 1.36, 0), b); B(ball(.12, -.83, 1.47, 0), b);
    H(ball(.25, 0, .24, 0, 1, 1.05, .98), b); H(ball(.19, 0, .15, -.15, 1.15, .8, .85), t); H(ball(.055, 0, .23, -.32, 1.25, .85, .8), '#231c18'); H(ball(.09, 0, .085, -.27, 1.3, .5, .6), '#8a4a4a'); H(ball(.085, 0, .115, -.285, 1.4, .45, .6), t); eyes(H, .1, .33, -.2, .035, '#17120f', 0); for (const s of [-1, 1]) { H(ball(.06, s * .21, .42, .03, 1, 1, .6), b); for (const k of [-1, 0, 1]) H(cyl(.004, .004, .2, 0, 0, 0, 4).rotateZ(Math.PI / 2 + k * .18 * s).translate(s * .26, .17 + k * .035, -.24), '#3a2c22'); }
    A(cap(.095, .46, 0, .28, 0), b); A(ball(.12, 0, .6, 0), b); return { neck: [0, 1.5, -.02], sh: [.27, 1.38, 0], rest: -.85, swing: .3, r: .55 }; },
  finn({ body: B, head: H, arm: A }) { const o = '#ec8a2a', c = '#f8ecd2', u = '#2d6096', n = '#1f5c40', k = '#231c18';
    B(cyl(.25, .3, .58, 0, 1.12, 0).scale(1, 1, .85), u); B(ball(.27, 0, 1.39, 0, 1, .6, .85), u); B(cyl(.305, .305, .06, 0, .84, 0).scale(1, 1, .86), '#d9702a'); B(ball(.29, 0, .78, 0, 1, .55, .85), '#33414f'); for (const s of [-1, 1]) { B(cap(.12, .34, s * .15, .42, 0), '#33414f'); B(ball(.14, s * .16, .08, -.08, 1, .55, 1.6), o); } B(cap(.1, .3, -.35, 1.18, 0), u); B(cyl(.105, .105, .05, -.35, .94, 0), '#d9702a'); B(ball(.12, -.36, .84, -.03), o);
    for (const [y, z, r, q] of [[.72, .34, .12, o], [.78, .54, .17, o], [.94, .7, .18, o], [1.14, .78, .14, c]]) B(ball(r, 0, y, z), q);
    H(ball(.26, 0, .25, 0, 1.05, 1, .95), o); for (const s of [-1, 1]) { H(ball(.16, s * .17, .14, -.09, .95, .75, .85), c); H(cone(.11, .34, s * .19, .55, .03, 4).rotateZ(0), o); H(cone(.065, .22, s * .19, .53, -.035, 4), '#f1c7b0'); H(box(.11, .02, .02, 0, 0, 0).rotateZ(-s * .2).translate(s * .105, .435, -.235), k); } H(cone(.13, .34, 0, 0, 0, 12).rotateX(-Math.PI / 2).translate(0, .17, -.32), o); H(ball(.1, 0, .11, -.3, 1, .55, 1.4), c); H(ball(.045, 0, .185, -.485), k); H(smile(.09, .01, 0, .16, -.4, 1.6), k); eyes(H, .105, .32, -.2, .07, '#3f9a4a');
    H(new THREE.SphereGeometry(.235, 16, 8, 0, 6.2832, 0, 1.5).scale(1, .85, 1).translate(0, .42, .02), n); H(cyl(.13, .13, .025, 0, .44, .26, 14).scale(1, 1, 1), n); A(cap(.1, .3, 0, .17, 0), u); A(cyl(.105, .105, .05, 0, .4, 0), '#d9702a'); A(ball(.12, 0, .52, 0), o); A(cap(.035, .1, 0, .66, 0), o); return { neck: [0, 1.48, -.02], sh: [.26, 1.36, 0], rest: -.15, swing: .04, r: .55 }; },
};

export function createMascots({ player, small }) {
  const group = new THREE.Group(), M = boatMaterial(), T = Math.PI / 180, list = MASCOTS.map(m => {
    const p = { body: [], head: [], arm: [] }, rig = new THREE.Group(), k = BUILD[m.id](Object.fromEntries(Object.entries(p).map(([n, a]) => [n, (g, c) => a.push(part(g, c))]))), mesh = a => new THREE.Mesh(mergeGeometries(a), M), body = mesh(p.body), head = mesh(p.head), arm = mesh(p.arm);
    head.position.set(...k.neck); arm.position.set(...k.sh); rig.add(body, head, arm); rig.rotation.order = 'YXZ'; rig.scale.setScalar(k.size || 1); group.add(rig); const [x, z] = m.at, home = -m.face * T;
    return { guest: true, who: m, id: m.id, name: m.name, x, z, y: player.surface(x, z, m.y), yaw: home, want: home, home, pose: 0, base: 0, head: 0, clock: m.id.length * 3.7, phase: 0, step: 0, speed: 0, rig, parts: { head, arm }, k };
  });
  return { group, list, update(focus, talking) {
    for (const p of list) { const d = Math.hypot(p.x - focus.x, p.z - focus.z); p.rig.visible = d < (small ? 90 : 150); if (!p.rig.visible) continue; const t = p.clock, chat = talking === p, hop = chat ? Math.abs(Math.sin(t * 5)) * .05 : 0;
      p.rig.position.set(p.x, p.y + hop, p.z); p.rig.rotation.set(0, p.yaw, Math.sin(t * 1.6) * (p.k.sway || .015)); p.parts.head.rotation.y = p.id === 'box' ? 0 : p.head * .7; p.parts.head.rotation.z = chat ? Math.sin(t * 2.6) * .07 : 0; p.parts.arm.rotation.z = p.k.rest + Math.sin(t * (chat ? 7 : 1.7)) * p.k.swing * (chat ? 1 : .35); }
  } };
}

// What somebody says when you ask about mascots: [answer, a clearer answer or null]
export function hintFrom(name, found) {
  const left = Object.keys(CLEAR).filter(i => !found(i)); if (!left.length) return ['You found all six? That is legendary. I have nothing left to tell you.', null];
  const mine = HINTS[name]; if (mine && !found(mine[0])) return [mine[1], CLEAR[mine[0]]];
  const i = left[Math.floor(Math.random() * left.length)]; return [(mine ? 'The one I knew about, you already found. But listen. ' : '') + VAGUE[i], CLEAR[i]];
}
