// =============================================================================
// PLACE JOBS, THE GORGE: WHERE THINGS ARE (lazy jobs chunk only). Plain numbers: no THREE, and nothing imported from src/world/ (a lazy jobs chunk must not pull a world stage or a
// start-up module into itself). Every number copied from the Gorge's own plan (the caves, the legs, the camp disc, the clan coats) is held equal to its source by test/jobsgorge.test.js.
// x east, z south (north is -z). Heights are the ground's own (the floor 0, the Lookout 4, the Wide Ledge and its turn 8, the clifftop 12).
// =============================================================================
/** @typedef {import('../../types/jobs.js').JobPoint} JobPoint */
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });
const ps = (/** @type {number[][]} */ ...a) => Object.freeze(a.map(([x, z]) => P(x, z)));

export const SPAWN = P(-44, -11);

// ---- the clan's own coats (copied from clancast.js CLAN_COATS.gorge; the test holds them equal): gingers, russets and white ---------------------------------------------------------
export const COATS = Object.freeze({
  guide: Object.freeze({ eyes: 'tabby', base: 0xc8682a, belly: 0xf0d2b0, accent: 0x8a3e16, scale: 1, stripes: true, headStripes: true }), // CLAN_COATS.gorge[0]
  home: Object.freeze({ eyes: 'tabby', base: 0xd9925a, belly: 0xf6e6d0, accent: 0xa4602c, scale: 1, stripes: true }), // CLAN_COATS.gorge[2]
  young: Object.freeze({ eyes: 'calico', base: 0xf2ece6, belly: 0xfaf8f4, accent: 0xc8682a, scale: 1, patch2: 0x5a3a2a, patches: true }), // CLAN_COATS.gorge[3]: near white, it reads in a dark cave
});

// ---- the way to the caves: a cat of the clan comes down to meet her in the Narrows ----------------------------------------------------------------------------------------------
// She waits just ahead of the spawn (up the corridor's north side, where the first frame has her), calls, and trots east along the Narrows, across the stream and waits on its east bank
// (the floor's x -8 to 2.4), looking back. From the bank every cave is inside the 45 m a heard cue may be.
export const GUIDE_AT = P(-41.5, -12.8);
export const STOP = P(-3.5, -10.8);
export const BANK = Object.freeze({ x: -5.5, z: -10.8, r: 2.5 }); // step 1 is done here, on the east bank by the stepping stones

// ---- the three caves (gorgeshape.js GORGE_CAVES; the test holds the mouths and the chambers equal) -------------------------------------------------------------------------------
// The lost young cat is in one, by the job seed. `young` is the middle of the chamber; `way` is how a cat walks her out and home (the cave's path, then the floor, the legs, the turn).
// Every way ends at HOME, the turn between the legs (z 32 to 35.5, y 8: never the camp), and goes on to where the clan cat waits.
export const HOME = P(11, 33.7); // the lead is done once she has trotted by here
export const HOME_R = 3;
export const GUIDE_HOME = P(15, 33.7); // the clan cat on the Wide Ledge's turn, outside the camp disc (centre (12, 41.5), r 5.2)
export const CAMP = P(12, 41.5);
export const CAMP_R = 5.2;
// up Leg A (x 2.4..5.4, z 34 to -2), over the Lookout, up Leg B (x 5.8..8.8, z -2 to 32) to the turn
const UP = [[3.9, 35], [3.9, 30], [3.9, 10], [3.9, -2], [4, -5], [7.3, -5], [7.3, -2], [7.3, 10], [7.3, 28], [7.3, 32.5], [9, 33.7], [11, 33.7], [15, 33.7]];
// down Leg C (x 9.2..12.2, from the clifftop at z -18 to the turn at z 32)
const DOWN = [[10.7, -18.5], [10.7, -10], [10.7, 10], [10.7, 21], [10.7, 30], [11, 33.7], [15, 33.7]];
export const CAVES = Object.freeze([
  Object.freeze({
    id: 'echo', mouth: P(-18, 23.5), young: P(-28.5, 32.5), where: Object.freeze({ x: -28.5, z: 32.5, r: 3 }),
    way: ps([-28.5, 32.5], [-27.5, 30], [-27.5, 23.5], [-18, 23.5], [-9, 28], [-2, 33], [0, 37], [3.9, 37], ...UP),
  }),
  Object.freeze({
    id: 'snug', mouth: P(15, 20.2), young: P(22.5, 9.5), where: Object.freeze({ x: 22.5, z: 9.5, r: 3 }),
    way: ps([22.5, 9.5], [22.5, 12], [22.5, 20.2], [15, 20.2], [13, 20.7], [10.7, 21], [10.7, 30], [11, 33.7], [15, 33.7]),
  }),
  Object.freeze({
    id: 'glitter', mouth: P(34, -24.5), young: P(41.5, -39.5), where: Object.freeze({ x: 41.5, z: -39.5, r: 3 }),
    way: ps([41.5, -39.5], [41.5, -37], [41.5, -24.5], [34, -24.5], [30, -21], [14, -20], ...DOWN),
  }),
]);

// ---- step 2: where the guide stands --------------------------------------------------------------------------------------------------------------------------------------------------
// At the mouth of the cave the mew comes from, 2.2 m out along the cave's own way (from the mouth toward the floor), looking in. A point of the cave's open ground (the test walks it).
export function mouthStand(/** @type {(typeof CAVES)[number]} */ c) {
  const i = c.way.findIndex((/** @type {JobPoint} */ p) => p.x === c.mouth.x && p.z === c.mouth.z);
  const n = c.way[i + 1], d = Math.hypot(n.x - c.mouth.x, n.z - c.mouth.z) || 1;
  return P(Math.round((c.mouth.x + ((n.x - c.mouth.x) / d) * 2.2) * 100) / 100, Math.round((c.mouth.z + ((n.z - c.mouth.z) / d) * 2.2) * 100) / 100);
}
// the way the cat walks from the east bank to a cave's mouth is the corridor a distant cat is kept out of during step 2: points every 7 m from the bank to the stand
export const caveStretch = (/** @type {(typeof CAVES)[number]} */ c) => {
  const a = BANK, b = mouthStand(c), n = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 7)), out = [];
  for (let j = 0; j <= n; j++) out.push(P(a.x + ((b.x - a.x) * j) / n, a.z + ((b.z - a.z) * j) / n));
  return out;
};

// ---- the glitter job (gorge-glitter) -------------------------------------------------------------------------------------------------------------------------
// The trouble waits on the stream's east bank by the stepping stones; the first chime comes from the Glitter Cave's mouth, 42 m off. Floor and legs only: nothing is climbed that a cat cannot walk.
export const GLINT_BANK = P(-4.5, -12.8);
export const GLITTER_MOUTH = P(34, -24.5);
export const GLITTER_DOOR = P(41.5, -36.8); // just inside the chamber, in sight of all three crystals
export const CRYSTALS = Object.freeze([
  Object.freeze({ x: 39.3, z: -39.2, color: 0xff6f86, voice: null }), // rose: the repeat machine's own chime
  Object.freeze({ x: 43.7, z: -39.2, color: 0x6fe88a, voice: 'bubble' }), // green, with a bubble note over it
  Object.freeze({ x: 41.5, z: -41.2, color: 0x6fb4ff, voice: 'squeak' }), // blue, with a high note over it
]);
export const GOLD_STONE = P(43, -40); // the world's gold-flecked stone (gorge-find-3)
export const GLITTER_RETRY = P(41.5, -36.8);
// the lit pads that show the way up from the floor: round the foot of leg A, up it, up leg B, up leg C to the clifftop and on to the cave (heights are the ground's)
export const GLITTER_STAIRS = Object.freeze([
  [-3, 0, 10], [-1, 0, 30], [3.9, 0, 36], [3.9, 1.33, 22], [3.9, 2.78, 9], [4, 4, -5], [7.3, 4.71, 4], [7.3, 6.35, 18], [9, 8, 33.7], [10.7, 8.8, 22], [10.7, 10.08, 6], [10.7, 11.52, -12], [18, 12, -21], [30, 12, -22], [34, 12, -24.5],
].map(([x, y, z]) => Object.freeze({ x, y, z })));

// ---- the toy job (gorge-toy): down the stream's north reach to the stepping stones ---------------------------------------------------------------------------
export const TOY_START = P(-8.75, -40);
export const TOY_PATH = Object.freeze([
  TOY_START, Object.freeze({ x: -8.9, z: -32, stop: 2.5 }), P(-8.6, -25), Object.freeze({ x: -8.85, z: -19, stop: 2 }), P(-8.75, -12.3),
]);
export const TOY_END = P(-8.75, -12.3); // against the stepping stones' north side, in the water
export const TOY_FAR_X = -9.15; // west of this the toy is out by the far bank
export const TOY_HIDES = Object.freeze([-36, -28, -22, -16].map((z) => P(-9.35, z))); // where a rush sends it: the far side
export const TOY_BANK = P(-6.6, -38);  // (step 1's circle is 1.5 m: noticing it from the west is not already there) // the east bank beside where it starts
export const PAW_AT = Object.freeze({ x: 6.1, y: 8.2, z: 37 }); // over the Wide Ledge's west rim: only ever looked at
