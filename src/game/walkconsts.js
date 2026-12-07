// Constants the walk (game/walk.js) and its split-out helpers (walksetup.js, walkareas.js ...) share: the
// grass keep-out radii, the salted streams of the moving systems, and the inert stand-ins for systems an
// area does not have. Lifted out of walk.js unchanged (engineering review F).
import { mulberry32 } from '../rng.js';

// Grass keep-out radii (plus grass.js's own 0.15 collider margin): a doormat
// is 0.8 x 0.5m (half-diagonal 0.47), so 0.6 + 0.15 clears it; a carryable is a
// 6-10cm toy, so 0.3 leaves it a small bare patch to sit on.
export const GRASS_REST_CLEAR = 0.6;
export const GRASS_ITEM_CLEAR = 0.3;
// Fish, golden mice and scenic spots sit on the ground and are what the kids
// hunt for; Seaside's dune grass reaches 0.3m, so each keeps a bare patch.
export const GRASS_FIND_CLEAR = 0.5;

// Review S2 (2026-11-19): the moving systems' own streams. Each is seeded from
// the walk's seed (roomSeed, or the solo walk's soloSeed) XOR its own salt, and
// none is walkRng: these systems draw lazily and per device (a phase for every
// critter that spawns, a wander roll whenever a ghost's timer runs out, a push
// whenever the ball is batted), the exact kind of consumer walkRng's warning
// in startWalk forbids. They used to be bare Math.random(). Nothing they shape
// rides the wire or has to agree between co-walkers: a room walk's partners
// now start their critters on the same phases where they spawn in the same
// order, and otherwise differ as they always did. Ghosts and gold mice are
// personal; the ball is this device's own.
export const CRITTER_MOTION_SALT = 0xc417e125;
export const GOLD_PHASE_SALT = 0x901d3c3e;
export const TOY_BAT_SALT = 0x7a4ba775;
export const GHOST_WANDER_SALT = 0x6405757a;
export const ownStream = (/** @type {number} */ seed, /** @type {number} */ salt) => mulberry32(((seed >>> 0) ^ salt) >>> 0);

// default session.ghosts before (or absent) an async spawn resolves — lets
// the render loop/updateInteractions/endWalk call the ghosts API
// unconditionally instead of null-checking it everywhere.
export const NO_GHOSTS = { list: [], nearest: () => null, update() {}, dispose() {} };
// Same idea for the den's tamed cats (v21 Stream 2): off the den walk the
// render loop, the prompt scan and endWalk still call them unconditionally.
export const NO_DEN_CATS = { list: [], littles: [], nearest: () => null, pet() {}, update() {}, dispose() {} };
// Clan Life Part 1: an area with no camp (the old areas, the den, the island)
// has no clan; the render loop, the prompt scan and endWalk call it anyway.
export const NO_CLAN_CATS = { list: [], nearest: () => null, greet() {}, boop() {}, update() {}, dispose() {} };
// Same idea for an area with no golden mice (the den today, a future area
// before its three are placed): every goldMice method the walk calls, inert.
// nearestUnfound is here because v18's Whisker Sense asks for it every frame.
export const NO_GOLD_MICE = {
  list: [], update() {}, checkFind: () => null, nearestUnfound: () => null,
  remove() {}, dispose() {},
};
// The den has no rival border: every call the render loop makes is inert, and
// there is no patrol to scent over a mark and no decal to scent over (Task 12).
export const NO_RIVAL = { update() {}, dispose() {}, patrolPos: () => null, borderMarks: null };
// An area's own per-walk life (areaData.life, the Gorge's shade, birds and
// ambience mix); every area without one gets this, so nothing changes there.
export const NO_AREA_LIFE = { update() {}, dispose() {} };
