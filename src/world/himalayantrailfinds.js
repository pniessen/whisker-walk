// HIMALAYAN TRAIL, THINGS TO DO (plain data, the older places' way: the build's return spreads these in). Eight finds along the whole walk, three views,
// six perches on things that stand there (the low walls' caps, the lookout bench, the firewood stack), two small animals (pikas and choughs: the yak calf and its mother are the life's own, himalayantraillife.js)
// and four small moments. Every spot is on ground a cat can walk to from the gateway (the contract proves it with walkFlood), so either player can do every one.
// Draws no random number and reads no clock. The animals reuse the walk's own kinds (mouse, bird) with their own names (game/labels.js) and a coat `tint`.
import * as P from './himalayantrailplan.js';
import { hash01 } from './hashmath.js';

const G = P.HIMALAYANTRAIL_GROUND;
const freeze = Object.freeze;
/** Where the low walls' stones stand: [x, z, yaw] round the shelf's rim and along the village's south edge (drawn in himalayantraildress.js). */
export function wallStones() {
  /** @type {[number, number, number][]} */ const out = [];
  const Sh = P.SHELF, R = Sh.r - 0.15; // on the very edge: a cat jumping off a cap stone outward was caught on the strip outside them (play-test r2)
  for (let a = 0; a < Math.PI * 2; a += 0.56 / R) {
    const x = Sh.x + R * Math.cos(a), z = Sh.z + R * Math.sin(a);
    if (P.pathGap(x, z) > 1.7 && Math.hypot(x - P.HIMALAYANTRAIL_SPAWN.x, z - P.HIMALAYANTRAIL_SPAWN.z) > 3.5) out.push([x, z, -a]);
  }
  const V = P.VILLAGE_FLAT, zs = V.z0 - V.width / 2 + 0.15;
  for (let x = V.x0 + 0.6; x < V.x1 - 0.3; x += 0.56) if (P.pathGap(x, zs) > 1.7 && P.propColliders().every((c) => Math.hypot(c.x - x, c.z - zs) > c.r + 0.9)) out.push([x, zs, 0]);
  return out;
}

export const PIKA = freeze({ type: 'mouse', labelAs: 'pika', tint: 0xc8b49a }); // a round grey-brown mouse-sized body
export const CHOUGH = freeze({ type: 'bird', labelAs: 'chough', tint: 0x3a3a44 }); // a black bird

export const FINDS = freeze([
  { id: 'himalayantrail-find-1', x: -37, z: 30.5, label: 'a smooth white pebble' }, // the arrival shelf
  { id: 'himalayantrail-find-2', x: -22, z: 18.5, label: 'a curl of birch bark' }, // leg 1
  { id: 'himalayantrail-find-3', x: -11.4, z: 11.3, label: 'a small blue gentian' }, // just past the hairpin, on the way on west (play-test r2: a cat on the landing faced the drop; the sparkle shows where the trail turns)
  { id: 'himalayantrail-find-4', x: -22.6, z: 2.3, label: 'a sprig of juniper' }, // leg 3 just past the second hairpin, on the way on east (play-test r2: as at the first, a cat on the landing faced the drop)
  { id: 'himalayantrail-find-5', x: -5.2, z: -6.6, label: 'a glossy black feather' }, // the west rim
  { id: 'himalayantrail-find-6', x: 17, z: -10, label: 'a tuft of soft yak wool' }, // the village, off the bridge
  { id: 'himalayantrail-find-7', x: 24, z: -15, label: 'a fat pine cone' }, // by the tea house
  { id: 'himalayantrail-find-8', x: 36.6, z: 5.2, label: 'a glittering flake of mica' }, // the far lookout
].map((f) => freeze(f)));

export const SCENICS = freeze([
  { id: 'himalayantrail-bridge-view', x: -6, z: -8, label: 'the rope bridge across the gorge' },
  { id: 'himalayantrail-mid-bridge', x: 7, z: -8, label: 'the gorge from the middle of the bridge' },
  { id: 'himalayantrail-far-peaks', x: 36, z: 4, label: 'the snow peaks from the far lookout' },
].map((s) => freeze(s)));

/** The top of wall stone i (its cap, when it has one: the even ones), as drawn in himalayantraildress.js. @param {number} i */
function wallTop(i) {
  const [x, z] = wallStones()[i], h = hash01(i, 1, 411);
  return { x, z, y: G.y(x, z) + (i % 2 === 0 ? 0.49 + 0.1 * h : 0.35 + 0.05 * h) };
}

/** Six perches: two cap stones on the shelf's wall, two on the village's, the lookout bench's seat and the firewood stack's top. */
export function himalayantrailPerches() {
  const walls = wallStones(), shelf = walls.map((w, i) => i).filter((i) => i % 2 === 0 && walls[i][1] > -1);
  const village = walls.map((w, i) => i).filter((i) => i % 2 === 0 && walls[i][1] < -20);
  const pick = (/** @type {number[]} */ ids, /** @type {number} */ n) => [ids[Math.floor(ids.length * 0.3)], ids[Math.floor(ids.length * 0.7)]].slice(0, n);
  return [
    ...pick(shelf, 2).map((i) => ({ ...wallTop(i), kind: 'stone' })),
    ...pick(village, 2).map((i) => ({ ...wallTop(i), kind: 'stone' })),
    { x: P.BENCH.x, z: P.BENCH.z, y: 5.49, kind: 'furniture', label: 'the lookout bench', vantage: true },
    { x: P.FIREWOOD.x, z: P.FIREWOOD.z, y: P.FIREWOOD.y + 0.75, kind: 'crate', label: 'the firewood stack' },
  ];
}

/** The firewood stack is solid (its perch's collider). */
export const FIREWOOD_COLLIDER = freeze({ x: P.FIREWOOD.x, z: P.FIREWOOD.z, r: 0.62 });

/** Where they live: two pikas by the shelf's wall and the village's, two choughs on the rim and the village. */
export function himalayantrailCritters() {
  return [
    { ...PIKA, x: -36.6, z: 24.8, x2: -35, z2: 23.4 },
    { ...PIKA, x: 33, z: -19, x2: 35.5, z2: -17 },
    { ...CHOUGH, x: -4.6, z: -9.6 },
    { ...CHOUGH, x: 22, z: -9.6 },
  ];
}

/** Cover for the pikas: gaps by the wall stones and under the firewood. */
export const HIDES = freeze([{ x: -39.5, z: 24.5 }, { x: P.FIREWOOD.x + 0.9, z: P.FIREWOOD.z }, { x: 35.8, z: -21.6 }].map((h) => freeze(h)));

export const MOMENTS = freeze([
  { id: 'pika-peek', ...PIKA, label: 'a pika popping out between the wall stones', x: -35, z: 24.5, from: { x: -38, z: 25.5 } },
  { id: 'pika-hay', ...PIKA, label: 'a pika scurrying off with a mouthful of grass', x: 36, z: -13, from: { x: 32.5, z: -19 } },
  { id: 'chough-rim', ...CHOUGH, label: 'a chough strutting along the gorge rim', x: -6.4, z: -6.2, from: { x: -4.4, z: -10 } },
  { id: 'chough-hop', ...CHOUGH, label: 'a chough hopping along the low wall', x: 22, z: -21, from: { x: 17, z: -21 } },
].map((m) => freeze({ ...m, from: freeze(m.from) })));
