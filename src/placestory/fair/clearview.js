// The follow camera keeps sight of her at the two places of this story where the Fair's own woodwork and canvas got in
// the way: the tent canopies either side of the bell pad, and the bandstand's posts and rail. These are merged into the
// Fair's big meshes, so they cannot fade; instead the camera comes in along its own side to just outside them and keeps
// its height, looking down at her. Plain numbers, no change to what the walk itself holds: yaw and zoom stay hers.
import { CAT_LOOK_Y } from '../../cat/model.js';
import { BAND, PAD } from './layout.js';

/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ x: number, z: number, r: number, top: number, near?: number }} Blocker  an upright round thing; near: only while she is that close to the bell pad */

const PAD_NEAR = 3.5;
/** (copied from world/fair.js STALLS and world/fairparts.js; test/placestoryfair.view.test.js holds them equal) */
export const BLOCKERS = Object.freeze(/** @type {Blocker[]} */ ([
  { x: 5.7, z: 16.5, r: 2.45, top: 3.65, near: PAD_NEAR }, // Teddy Bears' tent
  { x: 5.7, z: 26.5, r: 2.45, top: 3.65, near: PAD_NEAR }, // Lemonade's
  { x: BAND.x, z: BAND.z, r: 2.85, top: 3.3 },             // the bandstand: its posts and rail
]));
export const MIN_BACK = 0.7; // m: never nearer her than this, flat
const SOFT = 0.6;            // m beside a blocker over which the camera starts to come in, so it never jumps
const IN_RATE = 12, OUT_RATE = 3;

/**
 * How much of the flat way from `look` out to `cam` is clear (0..1).
 * @param {At} look @param {At} cam @param {At} cat
 */
function clearFraction(look, cam, cat) {
  const dx = cam.x - look.x, dz = cam.z - look.z;
  const len = Math.hypot(dx, dz);
  if (len <= MIN_BACK) return 1;
  let reach = len;
  for (const b of BLOCKERS) {
    if (b.near !== undefined && Math.hypot(cat.x - PAD.x, cat.z - PAD.z) > b.near) continue;
    const cx = b.x - look.x, cz = b.z - look.z;
    if (cx * cx + cz * cz <= b.r * b.r) continue; // she is in it or on it
    const along = (cx * dx + cz * dz) / len;
    if (along <= 0) continue; // behind her
    const side = Math.abs(cx * dz - cz * dx) / len;
    if (side >= b.r + SOFT) continue;
    const limit = side < b.r ? along - Math.sqrt(b.r * b.r - side * side) : along + (len - along) * ((side - b.r) / SOFT);
    // (a line that is already over its top there passes over it)
    if (limit < reach && look.y + (cam.y - look.y) * (limit / len) < b.top) reach = limit;
  }
  return Math.max(MIN_BACK, reach) / len;
}

/**
 * Run after the follow camera is placed, each frame.
 * @param {import('three').PerspectiveCamera | undefined} camera @param {{ climbOffset?: At }} player @param {boolean} reduced
 */
export function createClearView(camera, player, reduced) {
  let share = 1;
  const put = { x: NaN, y: NaN, z: NaN }; // where it was last put
  return (/** @type {number} */ dt, /** @type {At} */ cat, /** @type {boolean} */ leave) => {
    if (!camera) return;
    const p = camera.position;
    // not placed afresh since last time (a card holds the walk): it is already in
    if (p.x === put.x && p.y === put.y && p.z === put.z) return;
    if (leave) { share = 1; return; }
    const off = player.climbOffset;
    const look = { x: cat.x + (off?.x ?? 0), y: cat.y + (off?.y ?? 0) + CAT_LOOK_Y, z: cat.z + (off?.z ?? 0) };
    const want = clearFraction(look, p, cat);
    share = reduced ? want : share + (want - share) * Math.min(1, dt * (want < share ? IN_RATE : OUT_RATE));
    if (share > 0.999) { share = 1; return; }
    p.x = look.x + (p.x - look.x) * share;
    p.z = look.z + (p.z - look.z) * share;
    camera.lookAt(look.x, look.y, look.z);
    put.x = p.x; put.y = p.y; put.z = p.z;
  };
}
