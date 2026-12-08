// The den's Upstairs, room 1: the Playroom (the Apprentices' Den in the family's words). Behind the landing's first
// door (world/upstairs.js), bought there for 800 paws; ?upstairs=1 only. Bright, toys, bunting, a round window.
// Six spots for its own pieces (src/denrooms.js PLAYROOM_SPOTS), placed through the den shop, which shows this room's
// spots while she stands in it (ui/denroomshop.js); the Travelling Cart's pieces may stand here too. Two nap spots,
// where two of her tamed den cats take turns napping, picked by a fixed rule from her walk count (nothing saved, no
// random draw). Left by the door in the west wall.
//
// THE RULES are the den's: an open south side with a low rail, nothing tall in the camera wedge behind the landing
// spot, every spot clear of every other by 2 m, and the floor walkable with the widest piece in every spot
// (test/upstairs.test.js).
import { Group } from 'three';
import * as b from './builder.js';
import { roomShell, windowPane, door, box } from './upstairsparts.js';
import { buildLook, CART_DEN_BUILDERS } from './dencart.js';
import { PLAYROOM_LOOKS } from './playroomlooks.js';
import { PLAYROOM_SPOTS } from '../denrooms.js';
import { upWord } from '../upstairswords.js';
import { denResidents, colonyWear } from '../colony.js';
import { strayBreed } from '../straynames.js';

// ---------------------------------------------------------------------------
// THE PLAN
export const PLAYROOM_ID = 'playroom';
export const PLAYROOM_BOUNDS = Object.freeze({ minX: -5, maxX: 5, minZ: -5, maxZ: 5 });
export const PLAYROOM_SPAWN = Object.freeze({ x: 0, z: 3 });
export const PLAYROOM_CAMERA_WEDGE = Object.freeze({ halfWidth: 3, minZ: PLAYROOM_SPAWN.z + 0.5, maxH: 0.5 });
// the way out: the door in the west wall, back to the landing in front of the Playroom's door
export const PLAYROOM_EXIT = Object.freeze({ x: -5.55, z: 1.8, r: 0.75 });
export const PLAYROOM_EXIT_HOP = Object.freeze({ via: 'room1-out', from: 'playroom', to: 'upstairs', arrive: Object.freeze({ x: -4.5, z: -1, yaw: 0 }), get name() { return upWord('upstairs'); } });
// the two nap spots, a cushion each, either side of the landing spot and outside the camera wedge
export const PLAYROOM_NAPS = Object.freeze([Object.freeze({ id: 'nap-a', x: -3.6, z: 3.7 }), Object.freeze({ id: 'nap-b', x: 3.6, z: 3.7 })]);

// A den cat rests STAND_OFF (0.9) from its home, toward the room's middle (dencats.js, not imported: it carries the cat
// model; test/upstairs.test.js checks the two agree), so its home is that far out past the cushion.
const STAND_OFF = 0.9;
/** @param {{ x: number, z: number }} n */
export const napHome = (n) => { const k = (Math.hypot(n.x, n.z) + STAND_OFF) / Math.hypot(n.x, n.z); return { x: n.x * k, z: n.z * k }; };

// Which tamed den cats nap here today: two of them in turn, the turn moved on by every walk she finishes anywhere.
// Pure: the save in, [{ cat, nap }] out (none without a colony).
/** @param {{ colony?: import('../types/save.js').Colony | null, walks?: Record<string, unknown> } | null | undefined} state */
export function nappers(state) {
  const residents = state?.colony ? denResidents(state.colony) : [];
  if (!residents.length) return [];
  const walks = Object.values(state?.walks ?? {}).reduce((/** @type {number} */ n, w) => n + (typeof w === 'number' && Number.isInteger(w) && w > 0 ? w : 0), 0);
  const start = walks % residents.length;
  const count = Math.min(PLAYROOM_NAPS.length, residents.length);
  return Array.from({ length: count }, (_, i) => ({ cat: residents[(start + i) % residents.length].cat, nap: PLAYROOM_NAPS[i] }));
}
// ---------------------------------------------------------------------------

const WALL = 0xf6e7b0;
const FLOOR = 0xc89a5a;
const SKY = { top: 0x9fd4e8, horizon: 0xcfe8f0 };
const SKY_DUSK = { top: 0x2a3a5e, horizon: 0x6a5a7e };
const BUNTING = [0xe85a5a, 0xf2c14e, 0x6ac46a, 0x4fa8e0];

/** @type {Record<string, (spot: { x: number, z: number }) => { mesh: import('three').Object3D, collider?: { x: number, z: number, r: number } }>} */
const BUILDERS = {
  ...CART_DEN_BUILDERS,
  ...Object.fromEntries(Object.entries(PLAYROOM_LOOKS).map(([id, look]) => [id, (/** @type {{ x: number, z: number }} */ spot) => buildLook(look, spot)])),
};

function dress(/** @type {import('three').Object3D} */ scene, /** @type {{ wx: number, wz: number }} */ { wx, wz }) {
  // a big bright rug, a round window over the back wall's middle spot, a toy shelf high on the west wall
  scene.add(b.rugRect(0, -1.4, 7, 5, 0x4fa8e0, 0xf2c14e));
  windowPane(scene, { x: 0, y: 2.0, z: -wz + 0.12, w: 1.2, h: 0.9, face: 'n' });
  const shelf = box(0.3, 0.05, 1.6, 0x8a5a3a);
  shelf.position.set(-wx + 0.25, 1.5, -1.8);
  scene.add(shelf);
  [0xe85a5a, 0x6ac46a, 0xf2c14e].forEach((c, i) => {
    const toy = box(0.2, 0.2, 0.2, c);
    toy.position.set(-wx + 0.25, 1.63, -2.3 + i * 0.5);
    toy.rotation.y = i * 0.4;
    scene.add(toy);
  });
  // bunting along the three walls, high up: little flags, no shadow
  for (let i = 0; i < 18; i++) {
    const x = -wx + 0.6 + i * ((wx * 2 - 1.2) / 17);
    const flag = box(0.22, 0.26, 0.02, BUNTING[i % 4]);
    flag.position.set(x, 2.55 - Math.sin((i / 17) * Math.PI) * 0.18, -wz + 0.15);
    flag.rotation.z = Math.PI / 4;
    flag.scale.set(0.7, 0.7, 1);
    flag.userData.noCast = true;
    scene.add(flag);
  }
  // the two nap cushions
  for (const n of PLAYROOM_NAPS) {
    const cushion = box(0.9, 0.12, 0.7, n.x < 0 ? 0xd8506a : 0x7a6aa8);
    cushion.position.set(n.x, 0.06, n.z);
    scene.add(cushion);
  }
}

/** @param {import('three').Scene} scene @param {{ placed?: Record<string, string> }} [opts] */
export function build(scene, { placed = {} } = {}) {
  b.applySky(scene, SKY.top, SKY.horizon);
  const shell = roomShell(scene, { halfX: PLAYROOM_BOUNDS.maxX, halfZ: PLAYROOM_BOUNDS.maxZ, wall: WALL, floor: FLOOR, skirting: 0x4fa8e0 });
  const decor = new Group(); // one top-level group: the walk's merge works within one (render/mergeprops.js)
  dress(decor, shell);
  scene.add(decor);
  door(scene, { x: -shell.wx + 0.1, z: PLAYROOM_EXIT.z, face: 'w', colour: 0x4f8ac8, open: true });
  /** @type {{ x: number, z: number, r: number }[]} */ const colliders = [];
  const perches = /** @type {object[]} */ ([]);
  const boxes = /** @type {object[]} */ ([]);
  // Her pieces: one code path for the build and for the den shop's live re-place, as in the den (world/den.js).
  const pieces = new Map();
  /** @param {{ id: string, x: number, z: number }} spot @param {unknown} itemId @param {(m: import('three').Object3D) => void} [prepare] */
  function addPiece(spot, itemId, prepare) {
    const make = typeof itemId === 'string' && Object.hasOwn(BUILDERS, itemId) ? BUILDERS[itemId] : null;
    if (!make) return null;
    const built = make(spot);
    prepare?.(built.mesh);
    scene.add(built.mesh);
    if (built.collider) colliders.push(built.collider);
    pieces.set(spot.id, { itemId, mesh: built.mesh, collider: built.collider ?? null });
    return built.mesh;
  }
  /** @param {string} spotId */
  function removePiece(spotId) {
    const piece = pieces.get(spotId);
    if (!piece) return null;
    pieces.delete(spotId);
    piece.mesh.removeFromParent();
    const i = colliders.indexOf(piece.collider);
    if (i >= 0) colliders.splice(i, 1);
    return piece;
  }
  for (const spot of PLAYROOM_SPOTS) addPiece(spot, placed?.[spot.id]);
  const furniture = {
    at: (/** @type {string} */ spotId) => pieces.get(spotId)?.itemId ?? null,
    /** @param {string} spotId @param {string | null} itemId @param {{ prepare?: (m: import('three').Object3D) => void }} [o] */
    place(spotId, itemId, { prepare } = {}) {
      const spot = PLAYROOM_SPOTS.find((s) => s.id === spotId);
      const known = typeof itemId === 'string' && Object.hasOwn(BUILDERS, itemId) ? itemId : null;
      if (!spot || furniture.at(spotId) === known) return { added: null, removed: null, removedPerches: [] };
      const old = removePiece(spotId);
      return { added: known ? addPiece(spot, known, prepare) : null, removed: old?.mesh ?? null, removedPerches: [] };
    },
  };
  let gone = false;
  return {
    furniture,
    name: 'The Playroom',
    colliders,
    bounds: { ...PLAYROOM_BOUNDS },
    spawn: { ...PLAYROOM_SPAWN },
    boxes,
    pois: [],
    collectibles: [],
    scenics: [],
    critterSpawns: [],
    moments: [],
    puddles: [],
    tippables: [],
    perches,
    groundBounce: FLOOR,
    skyDusk: SKY_DUSK,
    // two tamed den cats asleep on the cushions (game/walkdencats.js builds them with dencats.js, as the garden's)
    /** @param {Parameters<typeof nappers>[0]} state @param {{ accessories?: Record<string, { slot?: string }> }} catalog */
    hideaway: (state, catalog) => nappers(state).map(({ cat, nap }) => ({
      name: cat.name, breed: strayBreed(cat.name), look: null, home: napHome(nap), moment: { act: 'nap', spot: 'home' }, wear: colonyWear(cat.wear, catalog?.accessories),
    })),
    /** @param {{ hop?: (o: { via: string, hopPlan: object }) => unknown }} ctx */
    life: (ctx) => ({
      update(/** @type {number} */ _dt, /** @type {number} */ _t, /** @type {{ x: number, z: number } | undefined} */ pos) {
        if (!pos || gone || Math.hypot(pos.x - PLAYROOM_EXIT.x, pos.z - PLAYROOM_EXIT.z) > PLAYROOM_EXIT.r) return;
        gone = true;
        Promise.resolve(ctx?.hop?.({ via: PLAYROOM_EXIT_HOP.via, hopPlan: PLAYROOM_EXIT_HOP })).then((r) => { if (r !== 'walked') gone = false; });
      },
      dispose() {},
    }),
  };
}
