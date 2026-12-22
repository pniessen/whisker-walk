// The Secret Garden: an old walled garden behind a hidden cat flap in the den (its plan, below, is data
// the tests read; the file draws it). It is its own small lazy place, like the den: reached only through the
// den's flap and left through its own, never on the world map or in a place list.
//
// THE LOOK. Mossy brick walls on three sides (north, east, west), a low kerb on the south side, because the
// follow camera sits behind the cat and a tall wall there would fill the frame, the den's open fourth wall
// again. An arched gate in the north wall, two rose arches over the paths, overgrown raised beds, a little
// fountain, fruit trees, a bench in the sun; and the fairy touches: a ring of oversized toadstools in the
// north-east corner, a few giant flowers at cat scale, sparkles round the fountain and fireflies at dusk.
// Cosy and magical, not neon: every glow is a warm, small, low-emissive thing.
//
// THE RULES. The ground is open and every solid thing has a circle collider (the test flood-fills it from the
// landing to every corner); nothing taller than GARDEN_CAMERA_WEDGE.maxH stands behind the landing; no
// water surface (the fountain's water is a flat disc, not a body of water: `puddles` and `waters` stay
// empty, as in the den); the hideaway cats are built by game/walkprops.js from `hideaway` below, with the
// den cats' own code (dencats.js), so petting one works as it does there.
import * as THREE from 'three'; import { deco } from '../cues.js';
import * as b from './builder.js';
import { litMaterial } from '../render/materials.js';
import { createGrowLife } from './gardengrow.js'; import { addFarView } from './gardenfar.js'; // the far ridges, clouds and cloud shadows
import { buildFountain } from './gardenfountain.js';
import { makeGardenWater } from './gardenwater.js';
import { paintGardenGround, withGardenGround } from './gardenground.js';
import { addRockAndBark } from './gardenrockbark.js'; // the weathering painted on the walls, trees, gate and fountain (one mesh, in the life so the tier reaches it)
import { makeGardenUndergrowth } from './gardenundergrowth.js';
import { withLocalUuids } from './localuuids.js';
import { tierName } from './natureplantbase.js';

// ---------------------------------------------------------------------------
// THE PLAN: the garden's facts as data (the den's flap, its twin, lives in denflap.js). Pure, so the tests read them.
export const GARDEN_ID = 'garden';

// The garden is 18 x 18 inside its walls (bounds +-9, walls at +-10).
export const GARDEN_WALL = 10;
export const GARDEN_BOUND = 9;
export const GARDEN_BOUNDS = Object.freeze({ minX: -GARDEN_BOUND, maxX: GARDEN_BOUND, minZ: -GARDEN_BOUND, maxZ: GARDEN_BOUND });

// She lands just inside the flap (west wall), facing north: the follow camera sits behind her (+z), over the low
// south kerb, never outside a tall wall.
export const GARDEN_SPAWN = Object.freeze({ x: -7, z: 5.5 });
export const GARDEN_ARRIVE = Object.freeze({ x: GARDEN_SPAWN.x, z: GARDEN_SPAWN.z, yaw: 0 });

// The camera's rule here, as the den's DEN_CAMERA_WEDGE: the volume behind the landing stays low (nothing taller
// than maxH within halfWidth of the spawn's x, from the spawn's z southward).
export const GARDEN_CAMERA_WEDGE = Object.freeze({ halfWidth: 3, minZ: GARDEN_SPAWN.z + 0.5, maxH: 0.5 });

// The garden's own flap, low in the west wall, under the wall's ivy. Walking into the circle goes home.
export const GARDEN_FLAP = Object.freeze({ x: -9.0, z: 5.5, r: 0.75 });

// the way back: the twin of the den's flap (denflap.js DEN_HOP); she lands just inside the den's, well clear of its circle
export const GARDEN_HOP = Object.freeze({ via: 'garden-flap', from: 'garden', to: 'den', arrive: Object.freeze({ x: -7.2, z: -1.7, yaw: 0 }), name: 'Your Den' });

// Where her other cats rest, six places in order of use: the bench in the sun, under the rose arch, beside the fountain,
// at the flower beds' edge, in the apple tree's shade and by the toadstool ring. Each has the two things it does there.
export const GARDEN_HOMES = Object.freeze([
  Object.freeze({ id: 'bench', x: 5.6, z: 4.6, acts: Object.freeze(['nap', 'groom']) }),
  Object.freeze({ id: 'arch', x: -4.2, z: -4.8, acts: Object.freeze(['groom', 'nap']) }),
  Object.freeze({ id: 'fountain', x: 3.2, z: -1.2, acts: Object.freeze(['knocked', 'groom']) }),
  Object.freeze({ id: 'beds', x: -4.6, z: 0.6, acts: Object.freeze(['knocked', 'nap']) }),
  Object.freeze({ id: 'tree', x: -6.0, z: -5.2, acts: Object.freeze(['nap', 'groom']) }),
  Object.freeze({ id: 'ring', x: 4.6, z: -5.8, acts: Object.freeze(['groom', 'nap']) }),
]);

const inFlap = (/** @type {{ x: number, z: number, r: number }} */ flap, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - flap.x, z - flap.z) <= flap.r;

const hash = (/** @type {string} */ s) => [...s].reduce((h, ch) => (h * 31 + ch.charCodeAt(0)) >>> 0, 17);

// Her cats that are not the one she walks: the ones she made (customCats) first, then the ready-made ones she
// has opened (state.unlocked.cats), the chicken left out. At most one per home. Each is
// { key, name, breed, look } (look is null for a ready-made cat).
/** @param {{ equipped?: { cat?: string, custom?: string | null }, customCats?: { id?: string, name?: string, personality?: string, look?: object }[], unlocked?: { cats?: string[] } } | null | undefined} state @param {{ cats?: Record<string, { name?: string }> }} catalog @param {readonly string[]} [homes] */
export function hideawayCats(state, catalog, homes = GARDEN_HOMES.map((h) => h.id)) {
  const eq = state?.equipped ?? {};
  const walked = typeof eq.custom === 'string' ? `custom:${eq.custom}` : `cat:${eq.cat}`;
  const out = [];
  for (const c of Array.isArray(state?.customCats) ? state.customCats : []) {
    const key = `custom:${c?.id}`;
    if (key === walked || typeof c?.name !== 'string') continue;
    out.push({ key, name: c.name, breed: 'tabby', look: c.look ?? null, personality: c.personality });
  }
  const unlocked = Array.isArray(state?.unlocked?.cats) ? state.unlocked.cats : [];
  for (const id of unlocked) {
    if (id === 'hagrid' || `cat:${id}` === walked || !catalog?.cats || !Object.hasOwn(catalog.cats, id)) continue;
    out.push({ key: `cat:${id}`, name: String(catalog.cats[id].name ?? id), breed: id, look: null });
  }
  return out.slice(0, homes.length);
}

/** Today's rest for each hideaway cat: { name, breed, look, home: {x, z}, moment: { act, spot: 'home' } }. */
/** @param {ReturnType<typeof hideawayCats>} cats @param {string} ymd */
export function hideawayPlan(cats, ymd) {
  return cats.map((c, i) => {
    const home = GARDEN_HOMES[i];
    const act = home.acts[hash(`${c.key}|${ymd}`) % home.acts.length];
    return { name: c.name, breed: c.breed, look: c.look, home: { x: home.x, z: home.z }, moment: { act, spot: 'home' }, wear: null };
  });
}
// ---------------------------------------------------------------------------

const mat = (/** @type {THREE.ColorRepresentation} */ color, /** @type {Parameters<typeof litMaterial>[1]} */ extra = undefined) => litMaterial(color, extra);
const box = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {THREE.ColorRepresentation} */ color, /** @type {Parameters<typeof litMaterial>[1]} */ extra = undefined) => new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat(color, extra));
const cyl = (/** @type {number} */ rt, /** @type {number} */ rb, /** @type {number} */ h, /** @type {THREE.ColorRepresentation} */ color, seg = 8, /** @type {Parameters<typeof litMaterial>[1]} */ extra = undefined) => new THREE.Mesh(new THREE.CylinderGeometry(rt, rb, h, seg), mat(color, extra));
const ball = (/** @type {number} */ r, /** @type {THREE.ColorRepresentation} */ color, /** @type {Parameters<typeof litMaterial>[1]} */ extra = undefined, seg = 7) => {
  const m = new THREE.Mesh(new THREE.SphereGeometry(r, seg, 5), mat(color, extra));
  if (r <= 0.12) m.userData.noCast = true; // blossoms, fruit and spots are too small to cast a shadow worth a draw
  return m;
};

const SKY = { top: 0x8ec2e6, horizon: 0xf0e2c0 }; // a soft afternoon
const SKY_DUSK = { top: 0x3a3560, horizon: 0xc98c74 };
const WALL = GARDEN_WALL;
const WALL_H = 2.8;
const KERB_H = 0.45;
const BRICK = 0xa8745c;

// Where the toadstools ring (north-east corner), and the garden's fixed solid things, as data so the tests and
// the cats read the same circles the meshes are drawn from.
export const RING = Object.freeze({ x: 6.6, z: -6.6, r: 1.7, n: 7 });
export const FOUNTAIN = Object.freeze({ x: 0, z: 0, r: 1.3 });
const TREES = Object.freeze([{ x: -7, z: -6.6, s: 1.15 }, { x: 7.6, z: 6.4, s: 1.0 }, { x: 7.5, z: -3.2, s: 0.95 }]);
const ARCHES = Object.freeze([
  { x: 0, z: -5.5, rot: 0 },     // over the north path, toward the gate
  { x: 5.5, z: 0, rot: Math.PI / 2 }, // over the east path
]);
const BEDS = Object.freeze([
  { x: -4.2, z: -2.8 }, { x: -4.2, z: 3.0 }, { x: 4.2, z: -2.8 }, { x: 4.2, z: 3.0 },
]);
const GIANTS = Object.freeze([
  { x: -8.3, z: -2.6, h: 1.5, c: 0xf2c84a }, { x: -8.3, z: 0.2, h: 1.2, c: 0xe87aa0 },
  { x: 8.3, z: 2.2, h: 1.6, c: 0xb58ae0 }, { x: 2.6, z: -8.3, h: 1.3, c: 0xf2f0e0 },
]);
const BENCH = Object.freeze({ x: 5.6, z: 5.4 });

// What the cat costs the walls does not matter (bounds stop her); everything else solid is here.
export const GARDEN_COLLIDERS = Object.freeze([
  { x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r },
  ...ARCHES.flatMap((a) => [-0.95, 0.95].map((s) => ({
    x: a.x + (a.rot ? 0 : s), z: a.z + (a.rot ? s : 0), r: 0.18,
  }))),
  ...TREES.map((t) => ({ x: t.x, z: t.z, r: 0.4 })),
  { x: BENCH.x - 0.5, z: BENCH.z, r: 0.45 }, { x: BENCH.x + 0.5, z: BENCH.z, r: 0.45 },
  ...GIANTS.map((g) => ({ x: g.x, z: g.z, r: 0.18 })),
  ...Array.from({ length: RING.n }, (_, i) => {
    const a = (i / RING.n) * Math.PI * 2;
    return { x: RING.x + Math.cos(a) * RING.r, z: RING.z + Math.sin(a) * RING.r, r: 0.22 };
  }),
]);

// ---------------------------------------------------------------------------
function walls(/** @type {THREE.Scene} */ scene) {
  const brick = (/** @type {number} */ w, /** @type {number} */ h, /** @type {number} */ d, /** @type {number} */ x, /** @type {number} */ y, /** @type {number} */ z) => {
    const m = b.surfBox(w, h, d, BRICK, 'brick', Math.max(w, d), h);
    m.position.set(x, y, z);
    scene.add(m);
    return m;
  };
  for (const sx of [-1, 1]) brick(0.4, WALL_H, WALL * 2, sx * WALL, WALL_H / 2, 0);
  // the north wall, with the gate's opening (x +-1.1, 2.1 high) left for the arch
  for (const sx of [-1, 1]) brick(WALL - 1.1, WALL_H, 0.4, sx * (1.1 + (WALL - 1.1) / 2), WALL_H / 2, -WALL);
  brick(2.2, WALL_H - 2.1, 0.4, 0, 2.1 + (WALL_H - 2.1) / 2, -WALL);
  // coping stones along the tops, and moss on the shady north wall
  for (const [w, d, x, z] of [[WALL * 2, 0.55, 0, -WALL], [0.55, WALL * 2, -WALL, 0], [0.55, WALL * 2, WALL, 0]]) {
    const cap = box(w, 0.12, d, 0xb8b0a0);
    cap.position.set(x, WALL_H + 0.06, z);
    scene.add(cap);
  }
  // (the moss and weathering are painted by gardenrockbark.js, added by the life)
  // the low south kerb: stone, knee-high, nothing the camera can mind
  const kerb = box(WALL * 2, KERB_H, 0.4, 0xa8a090);
  kerb.position.set(0, KERB_H / 2, WALL);
  scene.add(kerb);
}

// The gate: a stone arch of three pieces, a planked door, an iron ring. It does not open: the way back is
// the flap in the west wall.
function gate(/** @type {THREE.Scene} */ scene) {
  for (const sx of [-1, 1]) {
    const post = box(0.35, 2.3, 0.55, 0xb8b0a0);
    post.position.set(sx * 1.25, 1.15, -WALL + 0.1);
    scene.add(post);
  }
  const lintel = new THREE.Mesh(new THREE.TorusGeometry(1.2, 0.17, 5, 10, Math.PI), mat(0xb8b0a0));
  lintel.position.set(0, 2.1, -WALL + 0.1);
  scene.add(lintel);
  const door = box(2.2, 2.1, 0.12, 0x7a5a3a);
  door.position.set(0, 1.05, -WALL + 0.05);
  scene.add(door);
  const top = new THREE.Mesh(new THREE.CircleGeometry(1.1, 10, 0, Math.PI), mat(0x7a5a3a, { side: THREE.DoubleSide }));
  top.position.set(0, 2.1, -WALL + 0.12);
  scene.add(top);
  const ring = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.025, 5, 8), mat(0x3a3a3e));
  ring.position.set(0.5, 1.1, -WALL + 0.14);
  scene.add(ring);
  // a rose growing over the arch
  const roses = ball(0.9, 0x5a8a46, undefined, 6);
  roses.scale.set(1.9, 0.5, 0.5);
  roses.position.set(0, 2.45, -WALL + 0.35);
  scene.add(roses);
  for (let i = 0; i < 8; i++) {
    const r = ball(0.1, i % 3 ? 0xd8506a : 0xf2a0b0, undefined, 5);
    r.position.set(-1.5 + i * 0.42, 2.3 + Math.sin(i * 1.7) * 0.25, -WALL + 0.6);
    scene.add(r);
  }
}

function roseArch(/** @type {{ x: number, z: number, rot: number }} */ a) {
  const g = new THREE.Group();
  for (const s of [-0.95, 0.95]) {
    const post = cyl(0.06, 0.06, 2.1, 0x5a4a3a, 6);
    post.position.set(s, 1.05, 0);
    g.add(post);
    const leaves = ball(0.32, 0x4f8a42, undefined, 6);
    leaves.scale.set(1, 3, 1);
    leaves.position.set(s, 1.0, 0);
    g.add(leaves);
  }
  const top = new THREE.Mesh(new THREE.TorusGeometry(0.95, 0.06, 5, 10, Math.PI), mat(0x5a4a3a));
  top.position.set(0, 2.05, 0);
  g.add(top);
  const crown = ball(0.4, 0x4f8a42, undefined, 6);
  crown.scale.set(2.4, 0.5, 0.7);
  crown.position.set(0, 2.9 - 0.45, 0);
  g.add(crown);
  for (let i = 0; i < 9; i++) {
    const ang = (i / 8) * Math.PI;
    const rose = ball(0.09, i % 2 ? 0xe0506e : 0xf4b4c0, undefined, 5);
    rose.position.set(Math.cos(ang) * 0.95, 2.05 + Math.sin(ang) * 0.95 - 0.02, 0.1);
    g.add(rose);
  }
  g.position.set(a.x, 0, a.z);
  g.rotation.y = a.rot;
  return g;
}

const fountain = () => { const g = buildFountain(FOUNTAIN.r); g.position.set(FOUNTAIN.x, 0, FOUNTAIN.z); return g; }; // the rebuilt fountain (gardenfountain.js); its playing water is the life's (gardenwater.js)

function bed(/** @type {{ x: number, z: number }} */ bd, /** @type {object | null | undefined} */ wind) {
  const g = new THREE.Group();
  const frame = b.surfBox(2.4, 0.26, 1.3, 0x9a6a50, 'brick', 2.4, 0.26);
  frame.position.y = 0.13;
  g.add(frame);
  const soil = box(2.2, 0.06, 1.1, 0x4a3626);
  soil.position.y = 0.27;
  g.add(soil);
  // what is planted here is drawn by the garden's growing life (gardengrow.js); an empty bed shows only its weeds
  const weeds = ball(0.5, 0x5a8a42, undefined, 5);
  weeds.scale.set(1.8, 0.35, 0.7);
  weeds.position.set(0.2, 0.4, 0.1);
  g.add(weeds);
  g.position.set(bd.x, 0, bd.z);
  return g;
}

function giantFlower(/** @type {{ x: number, z: number, h: number, c: number }} */ f) {
  const g = new THREE.Group();
  const stem = cyl(0.04, 0.06, f.h, 0x4f8a3a, 5);
  stem.position.y = f.h / 2;
  g.add(stem);
  for (let i = 0; i < 7; i++) {
    const petal = ball(0.22, f.c, undefined, 5);
    petal.scale.set(1, 0.3, 1);
    const a = (i / 7) * Math.PI * 2;
    petal.position.set(Math.cos(a) * 0.3, f.h, Math.sin(a) * 0.3);
    g.add(petal);
  }
  const heart = ball(0.16, 0xf2b630, undefined, 6);
  heart.position.y = f.h + 0.04;
  g.add(heart);
  const leaf = ball(0.2, 0x4f8a3a, undefined, 5);
  leaf.scale.set(1.6, 0.18, 0.7);
  leaf.position.set(0.25, f.h * 0.4, 0);
  g.add(leaf);
  g.position.set(f.x, 0, f.z);
  return g;
}

// A ring of oversized toadstools: stalks a cat could shelter under, caps with a few pale spots. Their spots
// glow faintly (low emissive), the one fairy light that does not need dusk.
function toadstools() {
  const g = new THREE.Group();
  for (let i = 0; i < RING.n; i++) {
    const a = (i / RING.n) * Math.PI * 2;
    const h = 0.55 + ((i * 7) % 4) * 0.12;
    const x = RING.x + Math.cos(a) * RING.r;
    const z = RING.z + Math.sin(a) * RING.r;
    const stalk = cyl(0.1, 0.14, h, 0xf2ead8, 6);
    stalk.position.set(x, h / 2, z);
    g.add(stalk);
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.36 + (i % 3) * 0.06, 8, 4, 0, Math.PI * 2, 0, Math.PI / 2), mat(i % 2 ? 0xd8483a : 0xc86a9a, { side: THREE.DoubleSide }));
    cap.position.set(x, h, z);
    g.add(cap);
    for (let k = 0; k < 3; k++) {
      const spot = ball(0.05, 0xfff4d0, { emissive: 0xb89a50 }, 4);
      const sa = k * 2.1 + i;
      spot.position.set(x + Math.cos(sa) * 0.2, h + 0.2 + (k % 2) * 0.05, z + Math.sin(sa) * 0.2);
      g.add(spot);
    }
  }
  return g;
}

// The gravel paths (north-south, east-west, and the ring round the fountain) are painted into the lawn itself (gardenground.js), not laid on it as flat sheets.
/** The plan the painted ground reads (its own data stays here). */
const GROUND_PLAN = Object.freeze({ colliders: GARDEN_COLLIDERS, beds: BEDS, trees: TREES, ring: RING, fountain: FOUNTAIN, bench: BENCH, wall: WALL, half: GARDEN_BOUND });
/** @type {WeakMap<THREE.Scene, NonNullable<ReturnType<typeof paintGardenGround>>>} */ const painted = new WeakMap(); // each build's painted lawn, tiered and dressed by that scene's life

// A flat bit of the garden's own flap, low in the west wall under a curtain of ivy, so there is a way back
// to see: a small round-topped door and a lantern-glow above it.
function flapBack(/** @type {THREE.Scene} */ scene) {
  const door = box(0.05, 0.5, 0.55, 0x4a3626);
  door.position.set(-WALL + 0.22, 0.25, GARDEN_FLAP.z);
  scene.add(door);
  const arch = new THREE.Mesh(new THREE.CircleGeometry(0.275, 8, 0, Math.PI), mat(0x4a3626, { side: THREE.DoubleSide }));
  arch.rotation.y = Math.PI / 2;
  arch.position.set(-WALL + 0.25, 0.5, GARDEN_FLAP.z);
  scene.add(arch);
  const ivy = ball(0.5, 0x4f8a42, undefined, 5);
  ivy.scale.set(0.4, 1.0, 1.7);
  ivy.position.set(-WALL + 0.35, 0.75, GARDEN_FLAP.z - 0.3);
  scene.add(ivy);
}

function outside(/** @type {THREE.Scene} */ scene) {
  // beyond the kerb: a meadow and a hedge, so the open south side reads as a view and not a void
  const meadow = b.ground(60, 0x7aa65a, { surface: 'grass' });
  meadow.position.set(0, -0.04, 18);
  scene.add(meadow);
}

// ---------------------------------------------------------------------------
// Life: the sparkles round the fountain and the fireflies at dusk, a few small meshes that move on the
// walk's clock (reduced motion holds them still), and the way back through the flap.
function pointsOf(/** @type {number} */ n, /** @type {number} */ size, /** @type {number} */ color, /** @type {number} */ opacity) {
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(n * 3), 3));
  const pts = new THREE.Points(geo, new THREE.PointsMaterial({ color, size, transparent: true, opacity, depthWrite: false, blending: THREE.AdditiveBlending, sizeAttenuation: true }));
  pts.frustumCulled = false;
  return pts;
}

/** @param {{ trees?: { update: (t: number, pos?: { x: number, z: number }) => void, dispose: () => void, ready?: Promise<unknown> }, scene: THREE.Scene, tier?: Parameters<typeof makeGardenWater>[0]["tier"], progression?: Parameters<typeof createGrowLife>[0]["progression"], reducedMotion?: boolean, dusk?: boolean, hop?: (o: { via: string, hopPlan: object }) => unknown }} ctx */
/** The undergrowth's share of its tufts and bluebells for a walk's tier: 1 HIGH, 0.5 LOW, 0 LITE (none). @param {Parameters<typeof tierName>[0]} tier */
const undergrowthShare = (tier) => ({ high: 1, low: 0.5, lite: 0 })[tierName(tier)] ?? 1;

/** @param {{ scene: THREE.Scene, tier?: Parameters<typeof makeGardenWater>[0]["tier"], progression?: Parameters<typeof createGrowLife>[0]["progression"], reducedMotion?: boolean, dusk?: boolean, hop?: (o: { via: string, hopPlan: object }) => unknown }} ctx */
export function createGardenLife(ctx) {
  const trees = ctx.trees;
  const scene = ctx.scene;
  const still = !!ctx.reducedMotion;
  const dusk = !!ctx.dusk;
  // the fountain plays (veils, jet, rings, a damp band on the paving): the walk gives its tier. The little square sparkles stay only where no tier is given (they were the old fountain's water)
  const water = ctx.tier === undefined ? null : makeGardenWater({ seed: 0x6a2d, x: FOUNTAIN.x, z: FOUNTAIN.z, r: FOUNTAIN.r, tier: ctx.tier, reducedMotion: still });
  if (water) scene.add(water.object);
  // the undergrowth (gardenundergrowth.js): grass tufts in the drifts and bluebells under the apple tree. Made inside withLocalUuids so the uuids stay the same on every device; the walk's tier gives it (LITE: none)
  const undergrowth = ctx.tier === undefined ? null : withLocalUuids('garden-undergrowth-uuids', () => makeGardenUndergrowth(undergrowthShare(ctx.tier), { reducedMotion: still }));
  if (undergrowth) scene.add(undergrowth.object);
  const sparkles = water ? null : pointsOf(14, 0.1, deco(0xfff0b8, 0xffffff), 0.85);
  if (sparkles) scene.add(sparkles);
  const flies = dusk ? pointsOf(26, 0.16, deco(0xe8f08a, 0xe4f2ff), 0.95) : null;
  if (flies) scene.add(flies);
  let hopped = false;
  const rockbark = addRockAndBark(sparkles ?? water?.object ?? scene, /** @type {Parameters<typeof addRockAndBark>[1]} */ (ctx.tier)); // a child of the sparkles (or of the water that replaced them), so the scene still holds one child for them (and a second at dusk)
  // the beds she plants (gardengrow.js): only on a real walk, where the walk hands the life its progression
  const grow = ctx.progression ? createGrowLife({ scene, progression: ctx.progression, beds: BEDS, bowl: { x: FOUNTAIN.x, y: 1.45, z: FOUNTAIN.z }, dusk, reducedMotion: still }) : null;
  const place = (/** @type {THREE.Points} */ pts, /** @type {number} */ n, /** @type {(i: number, a: Float32Array) => void} */ fn) => {
    const arr = /** @type {Float32Array} */ (pts.geometry.attributes.position.array);
    for (let i = 0; i < n; i++) fn(i, arr);
    pts.geometry.attributes.position.needsUpdate = true;
  };
  const move = (/** @type {number} */ t) => {
    if (sparkles) place(sparkles, 14, (/** @type {number} */ i, /** @type {Float32Array} */ a) => {
      const ph = i * 0.9 + (still ? 0 : t * 0.7);
      a[i * 3] = FOUNTAIN.x + Math.cos(i * 2.4) * (0.5 + 0.5 * Math.sin(ph) ** 2) * 1.2;
      a[i * 3 + 1] = 0.7 + ((ph * 0.35) % 1) * 1.1;
      a[i * 3 + 2] = FOUNTAIN.z + Math.sin(i * 2.4) * (0.5 + 0.5 * Math.sin(ph) ** 2) * 1.2;
    });
    if (flies) {
      place(flies, 26, (/** @type {number} */ i, /** @type {Float32Array} */ a) => {
        const h = Math.sin(i * 12.9898) * 43758.5453;
        const bx = ((h - Math.floor(h)) - 0.5) * 17;
        const h2 = Math.sin(i * 78.233) * 12345.6789;
        const bz = ((h2 - Math.floor(h2)) - 0.5) * 17;
        const s = still ? 0 : t;
        a[i * 3] = bx + Math.sin(s * 0.5 + i) * 0.7;
        a[i * 3 + 1] = 0.6 + (i % 5) * 0.28 + Math.sin(s * 0.9 + i * 1.7) * 0.2;
        a[i * 3 + 2] = bz + Math.cos(s * 0.4 + i * 2.1) * 0.7;
      });
      flies.material.opacity = still ? 0.85 : 0.65 + 0.3 * Math.sin(t * 2.3);
    }
  };
  move(0);
  return {
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ pos) {
      move(t);
      water?.update(t);
      undergrowth?.update(t);
      grow?.update(dt, t, pos);
      trees?.update(t, pos);
      if (!hopped && pos && inFlap(GARDEN_FLAP, pos.x, pos.z)) {
        hopped = true;
        Promise.resolve(ctx.hop?.({ via: GARDEN_HOP.via, hopPlan: GARDEN_HOP })).then((r) => { if (r !== 'walked') hopped = false; }); // refused or failed: she can try again
      }
    },
    promptAt: (/** @type {{ x: number, z: number }} */ pos) => grow?.promptAt(pos) ?? null,
    interact: () => grow?.interact(),
    dispose() {
      grow?.dispose();
      if (water) { scene.remove(water.object); water.dispose(); }
      if (undergrowth) { scene.remove(undergrowth.object); undergrowth.dispose(); }
      trees?.dispose();
      rockbark.dispose();
      for (const p of [sparkles, flies]) {
        if (!p) continue;
        scene.remove(p);
        p.geometry.dispose();
        p.material.dispose();
      }
    },
  };
}

/** The kit trees load in their own stage (the world is built at once, the trees join the scene a moment later); `ready` settles when they are in. @param {THREE.Scene} scene @param {{ tier?: unknown, reducedMotion?: boolean }} o */
function lazyTrees(scene, o) {
  /** @type {{ update: (t: number, pos?: { x: number, z: number }) => void, dispose: () => void } | null} */
  let real = null;
  let gone = false;
  const ready = import('./gardentrees.js').then((m) => {
    real = m.createGardenTrees(/** @type {Parameters<typeof m.createGardenTrees>[0]} */ ({ scene, ...o }));
    if (gone) real.dispose();
  });
  return { ready, update: (/** @type {number} */ t, /** @type {{ x: number, z: number } | undefined} */ pos) => real?.update(t, pos), dispose() { gone = true; real?.dispose(); } };
}

/** @param {THREE.Scene} scene @param {{ wind?: object | null, water?: { quality?: unknown, reducedMotion?: boolean } }} [opts] */
export function build(scene, { wind, water } = {}) {
  b.applySky(scene, SKY.top, SKY.horizon);
  const lawn = b.ground(WALL * 2 + 2, 0x6fa052, { surface: 'grass' });
  lawn.name = 'garden:ground';
  scene.add(lawn);
  const paint = paintGardenGround(scene, GROUND_PLAN); // the lawn's painted floor, paths and all (gardenground.js)
  if (paint) painted.set(scene, paint);
  walls(scene);
  gate(scene);
  flapBack(scene);
  outside(scene);
  scene.add(fountain());
  for (const a of ARCHES) scene.add(roseArch(a));
  for (const bd of BEDS) scene.add(bed(bd, wind));
  for (const f of GIANTS) scene.add(giantFlower(f));
  scene.add(toadstools());
  const bench = b.bench(BENCH.x, BENCH.z, 0);
  scene.add(bench);
  const trees = lazyTrees(scene, { tier: water?.quality, reducedMotion: !!water?.reducedMotion }); // the apple trees, the young quince and the tall trees over the walls: a lazy stage (gardentrees.js), so the Garden's own chunk stays small

  const colliders = GARDEN_COLLIDERS.map((c) => ({ ...c }));
  const ymdOf = () => new Date().toISOString().slice(0, 10);
  return {
    name: 'The Secret Garden',
    treesReady: trees.ready,
    colliders,
    bounds: { ...GARDEN_BOUNDS },
    spawn: { ...GARDEN_SPAWN },
    boxes: [],
    pois: [],
    collectibles: [],
    scenics: [],
    critterSpawns: [],
    moments: [],
    puddles: [],
    tippables: [],
    perches: [],
    groundBounce: 0x6fa052,
    skyDusk: SKY_DUSK,
    // her other cats, resting here today: game/walkprops.js builds them with dencats.js
    hideaway: (/** @type {Parameters<typeof hideawayCats>[0]} */ state, /** @type {Parameters<typeof hideawayCats>[1]} */ catalog, ymd = ymdOf()) => hideawayPlan(hideawayCats(state, catalog), ymd),
    life: (/** @type {Parameters<typeof createGardenLife>[0] & { tier?: unknown }} */ ctx) => { const s = ctx?.scene ?? scene; return addFarView(withGardenGround(createGardenLife({ ...ctx, scene: s, trees }), { scene: s, reducedMotion: ctx?.reducedMotion, tier: ctx?.tier }, painted.get(s) ?? null, GROUND_PLAN), { ...ctx, scene: s, tier: /** @type {Parameters<typeof addFarView>[1]['tier']} */ (ctx?.tier) }); },
  };
}
