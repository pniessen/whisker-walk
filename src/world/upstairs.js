// The den's Upstairs: the landing (paw sink B, room 1; docs/superpowers/specs/2026-12-07-bigger-den-design.md).
// Reached only through the den's painted north door (world/denupdoor.js) with ?upstairs=1, left by the door at its
// west end. A short hall with a window at the east end, a runner, and three doors in the north wall, each with its
// room's name and a paw jar: her paws against the price. The first door (the Playroom) opens when she buys it here;
// the other two stay painted shut with their prices showing (rooms 2 and 3 wait for the children's ideas, decision 4).
//
// Its own small lazy place, like the Secret Garden: no catalog row, no map entry, no walk count. The plan below is data
// the tests read.
import { Group } from 'three';
import * as b from './builder.js';
import { roomShell, windowPane, door, jarSign, box } from './upstairsparts.js';
import { ROOM_ORDER, ROOM_PRICES } from '../denrooms.js';
import { upWord } from '../upstairswords.js';
import { upstairsOn } from '../upstairsflag.js';
import { createConfirmCard, spendAsk } from '../ui/confirmcard.js';

// ---------------------------------------------------------------------------
// THE PLAN
export const UP_ID = 'upstairs';
// The hall: 14 x 6 inside its walls (bounds), walls a metre further out, the open rail to the south. (An arrival is kept
// 2 m inside the bounds by the walk, world/spots.js clearSpot: every landing spot below is.)
export const UP_BOUNDS = Object.freeze({ minX: -7, maxX: 7, minZ: -3, maxZ: 3 });
// She arrives from the den at the west end facing north (the den door's DEN_UP_HOP lands her here).
export const UP_SPAWN = Object.freeze({ x: -5, z: 0.8 });
// The camera's rule, the den's: nothing taller than maxH behind the landing spot.
export const UP_CAMERA_WEDGE = Object.freeze({ halfWidth: 3, minZ: UP_SPAWN.z + 0.5, maxH: 0.5 });
// The three doors, in the north wall (its inner face at z -3.9), in the rooms' order. Walking into a circle goes in
// (only through a door she owns).
export const UP_DOORS = Object.freeze(ROOM_ORDER.map((id, i) => Object.freeze({ id, x: -4.5 + i * 4.5, z: -3.5, r: 0.7 })));
// The way down: a door in the west wall.
export const UP_STAIR = Object.freeze({ x: -7.55, z: 0, r: 0.7 });
export const UP_DOWN_HOP = Object.freeze({ via: 'up-stairs', from: 'upstairs', to: 'den', arrive: Object.freeze({ x: -6, z: -6, yaw: 0 }), get name() { return upWord('den'); } });
// Through the first door to the Playroom (world/playroom.js PLAYROOM_SPAWN).
export const UP_ROOM_HOP = Object.freeze({ via: 'up-room1', from: 'upstairs', to: 'playroom', arrive: Object.freeze({ x: 0, z: 3, yaw: 0 }), get name() { return upWord('room1'); } });
// How near a shut door she must be for its prompt.
export const UP_ASK_NEAR = 1.5;
const PLANT = Object.freeze({ x: 7.3, z: -3.3, r: 0.35 }); // tucked in the far corner, past the bounds: nothing to walk round
export const UP_COLLIDERS = Object.freeze([Object.freeze({ x: PLANT.x, z: PLANT.z, r: PLANT.r })]);

/** @typedef {{ points?: unknown, den?: { owned?: unknown } } | null | undefined} UpState the part of the save the landing reads */
/** Is the room hers? @param {UpState} state @param {string} id */
export const roomOwned = (state, id) => { const owned = state?.den?.owned; return Array.isArray(owned) && owned.includes(id); };
/** What the sign over a door says, and how full its jar is. @param {string} id @param {UpState} state */
export function doorSign(id, state) {
  const price = ROOM_PRICES[/** @type {keyof typeof ROOM_PRICES} */ (id)];
  const points = Math.max(0, Number(state?.points) || 0);
  const name = upWord(id).replace(/^the /, 'The ');
  if (roomOwned(state, id)) return { lines: [name, upWord('open')], fill: 1 };
  return { lines: [name, upWord('jar', points, price)], fill: Math.min(1, points / price) };
}
const inCircle = (/** @type {{ x: number, z: number, r: number }} */ c, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(x - c.x, z - c.z) <= c.r;
// ---------------------------------------------------------------------------

const WALL = 0xe8d4b4;
const FLOOR = 0x9a7048;
const SKY = { top: 0x9fd4e8, horizon: 0xcfe8f0 };
const SKY_DUSK = { top: 0x2a3a5e, horizon: 0x6a5a7e };
const DOOR_COLOURS = Object.freeze([0x4f8ac8, 0xe0a040, 0x6a5a9a]); // bright blue (the Playroom), sun yellow, dusk violet

/** The landing's life: the jars and signs follow her purse, the doors take her through, the first door can be bought. */
/** @param {{ doors: ReturnType<typeof door>[], signs: ReturnType<typeof jarSign>[], progression?: { state: UpState, buyDenItem: (id: string) => boolean }, audio?: { findChime?: () => void }, hop?: (o: { via: string, hopPlan: object }) => unknown, bought?: () => void }} ctx */
export function createLandingLife(ctx) {
  const prog = ctx.progression;
  let gone = false;
  let wait = 0;
  let pending = /** @type {string | null} */ (null);
  /** @type {ReturnType<typeof createConfirmCard> | null} */ let card = null;
  const refresh = () => {
    const state = prog?.state;
    UP_DOORS.forEach((d, i) => {
      const s = doorSign(d.id, state);
      ctx.signs[i].update(s.lines, s.fill);
      ctx.doors[i].setOpen(roomOwned(state, d.id));
    });
  };
  refresh();
  const hopTo = (/** @type {object & { via: string }} */ plan) => {
    gone = true;
    Promise.resolve(ctx.hop?.({ via: plan.via, hopPlan: plan })).then((r) => { if (r !== 'walked') gone = false; }); // refused or failed: she can try again
  };
  const buy = () => {
    if (!prog || !prog.buyDenItem('room1')) return;
    ctx.bought?.();
    refresh();
    ctx.audio?.findChime?.();
  };
  const ask = () => {
    const price = ROOM_PRICES.room1;
    const opts = { ...spendAsk({ kind: 'place', name: upWord('room1'), price, points: Number(prog?.state?.points) || 0 }), onYes: buy };
    if (typeof document === 'undefined') return; // no page (a test): nothing is bought without the card's Yes
    card ??= createConfirmCard({
      mount: (/** @type {HTMLElement} */ el) => {
        el.addEventListener('keydown', (e) => e.stopPropagation()); // her keys answer the card, not the walk
        (document.getElementById('app') ?? document.body).appendChild(el);
      },
    });
    card.ask(opts);
  };
  return {
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ pos) {
      wait -= dt;
      if (wait <= 0) { wait = 0.5; refresh(); } // her purse can change under the walk (a sync): twice a second is plenty
      if (!pos || gone) return;
      if (inCircle(UP_STAIR, pos.x, pos.z)) { hopTo(UP_DOWN_HOP); return; }
      if (inCircle(UP_DOORS[0], pos.x, pos.z) && roomOwned(prog?.state, 'room1')) hopTo(UP_ROOM_HOP);
    },
    // The first door's offer, when she is at it, it is shut and she has the paws (the jar says the rest).
    promptAt(/** @type {{ x: number, z: number }} */ pos) {
      pending = null;
      const d = UP_DOORS[0];
      const state = prog?.state;
      if (!upstairsOn() || !pos || Math.hypot(pos.x - d.x, pos.z - UP_BOUNDS.minZ) > UP_ASK_NEAR || roomOwned(state, d.id)) return null;
      if (!(Number(state?.points) >= ROOM_PRICES.room1)) return null;
      pending = d.id;
      return upWord('ask', upWord('room1'), ROOM_PRICES.room1);
    },
    interact() {
      const p = pending;
      pending = null;
      if (p === 'room1') ask();
    },
    dispose() { card?.close?.(); },
  };
}

/** @param {import('three').Scene} scene */
export function build(scene) {
  b.applySky(scene, SKY.top, SKY.horizon);
  const { wx, wz } = roomShell(scene, { halfX: UP_BOUNDS.maxX, halfZ: UP_BOUNDS.maxZ, wall: WALL, floor: FLOOR, skirting: 0xf4ead8 });
  // the runner down the hall, and the window at its east end
  scene.add(b.rugRect(0.5, 0.2, 12.5, 1.5, 0x8a3a3a, 0xe8c890));
  windowPane(scene, { x: wx - 0.12, y: 1.6, z: 0, w: 1.6, h: 1.3, face: 'e' });
  // the three doors, their signs and jars
  const doors = UP_DOORS.map((d, i) => door(scene, { x: d.x, z: -wz + 0.1, face: 'n', colour: DOOR_COLOURS[i], live: i === 0 }));
  const signs = UP_DOORS.map((d) => {
    const s = doorSign(d.id, null);
    return jarSign(scene, { x: d.x, z: -wz + 0.1, lines: s.lines, fill: s.fill });
  });
  // the way down: a door in the west wall with a little sign
  door(scene, { x: -wx + 0.1, z: UP_STAIR.z, face: 'w', colour: 0x7a5230, open: true });
  const down = box(0.04, 0.18, 0.7, 0xb8862e, { metalness: 0.3, roughness: 0.5 });
  down.position.set(-wx + 0.14, 2.35, UP_STAIR.z);
  down.userData.noCast = true;
  // a plant in the far corner, two pictures between the doors (one group, so the walk's merge joins them)
  const decor = new Group();
  scene.add(decor);
  decor.add(b.pottedPlant(PLANT.x, PLANT.z, 0.9), down);
  for (const x of [-2.25, 2.25]) {
    const frame = box(0.7, 0.55, 0.04, 0x6a4a2a);
    frame.position.set(x, 1.7, -wz + 0.13);
    const pic = box(0.58, 0.43, 0.02, x < 0 ? 0x8fc0a0 : 0xe8b0a0);
    pic.position.set(x, 1.7, -wz + 0.16);
    pic.userData.noCast = true;
    decor.add(frame, pic);
  }
  return {
    name: 'Upstairs',
    colliders: UP_COLLIDERS.map((c) => ({ ...c })),
    bounds: { ...UP_BOUNDS },
    spawn: { ...UP_SPAWN },
    boxes: [],
    pois: [],
    collectibles: [],
    scenics: [],
    critterSpawns: [],
    moments: [],
    puddles: [],
    tippables: [],
    perches: [],
    groundBounce: FLOOR,
    skyDusk: SKY_DUSK,
    /** @param {Omit<Parameters<typeof createLandingLife>[0], 'doors' | 'signs'>} ctx */
    life: (ctx) => createLandingLife({ ...ctx, doors, signs }),
    // the pictures' hooks: the doors and jars (tools/verify and the tests read them)
    rig: { doors, signs },
  };
}
