// =============================================================================
// DRAWN FLOORS. Plank decks, jetties, stone lips, stepping stones and soft
// heaps that stand a little proud of an area's ground. An area lists them as
// `floors` (metres ABOVE its ground); the walk draws the cat on top of them
// instead of sunk into them. Looks only: no rule, collider, perch or find
// reads these, so a walk plays exactly as before.
// =============================================================================

// A rect {x0,x1,z0,z1}, a plank {ax,az,bx,bz,w} or a disc {x,z,r}, each with `top`.
/** @typedef {{ top: number, x0?: number, x1?: number, z0?: number, z1?: number, ax?: number, az?: number, bx?: number, bz?: number, w?: number, x?: number, z?: number, r?: number }} Floor */

// Places whose area records are pinned (the Gorge's guard test; the Gorge, Pines, Moor and Woods tests that mirror one another's
// keys) list their floors here: the stepping stones, the log bridges and the Pines' plank to the island (world/lake.js).
export const FLOORS_BY_AREA = Object.freeze(/** @type {Record<string, readonly Floor[]>} */ ({ gorge: [{ x0: -10.5, x1: -7, z0: -11.75, z1: -10.25, top: 0.11 }],
  woods: [{ x0: -5.4, x1: -3.6, z0: -15.5, z1: -7.5, top: 0.16 }, { x0: 16.5, x1: 24.5, z0: -29.75, z1: -28.25, top: 0.11 }],
  river: [{ x0: -22.9, x1: -21.1, z0: -35.5, z1: -27.5, top: 0.16 }, { x0: 27.25, x1: 28.75, z0: -15.5, z1: -7.5, top: 0.11 }],
  moor: [{ x0: 3.1, x1: 4.9, z0: -5.5, z1: 2.5, top: 0.16 }, { x0: 16.5, x1: 24.5, z0: 29.25, z1: 30.75, top: 0.11 }],
  pines: [{ x0: -33.5, x1: -25.5, z0: -30.9, z1: -29.1, top: 0.16 }, { x0: -42.75, x1: -41.25, z0: -12.5, z1: -4.5, top: 0.11 }, { ax: 10, az: 4, bx: 20.56, bz: 18.08, w: 2, top: 0.12 }] }));

// How far outside its edge a floor starts to lift her, so a step up is not a pop.
export const RAMP = 0.2;

// Metres from (x, z) to the shape's edge (0 on or inside it).
function outside(/** @type {Floor} */ f, /** @type {number} */ x, /** @type {number} */ z) {
  if (f.r !== undefined) return Math.max(0, Math.hypot(x - Number(f.x), z - Number(f.z)) - f.r);
  if (f.w !== undefined) {
    const ax = Number(f.ax), az = Number(f.az), dx = Number(f.bx) - ax, dz = Number(f.bz) - az;
    const len = Math.hypot(dx, dz) || 1;
    const along = ((x - ax) * dx + (z - az) * dz) / len;
    const across = ((x - ax) * dz - (z - az) * dx) / len;
    return Math.hypot(Math.max(0, -along, along - len), Math.max(0, Math.abs(across) - f.w / 2));
  }
  return Math.hypot(Math.max(0, Number(f.x0) - x, x - Number(f.x1)), Math.max(0, Number(f.z0) - z, z - Number(f.z1)));
}

// The height to stand her at over (x, z): the highest floor there, eased over RAMP at its edge; 0 away from them all.
export function floorAt(/** @type {readonly Floor[]} */ floors, /** @type {number} */ x, /** @type {number} */ z) {
  let best = 0;
  for (let i = 0; i < floors.length; i++) {
    const f = floors[i];
    if (f.top <= best) continue;
    const d = outside(f, x, z);
    if (d < RAMP) best = Math.max(best, f.top * (1 - d / RAMP));
  }
  return best;
}

// The walk's ground with the area's floors on it, as `lift(x, z)`. A ground without floors is returned as it was.
export function withFloors(/** @type {import('./types/gameplay.js').Ground} */ ground, /** @type {readonly Floor[] | undefined} */ floors) {
  if (!floors?.length) return ground;
  return Object.freeze({ ...ground, lift: (/** @type {number} */ x, /** @type {number} */ z) => floorAt(floors, x, z) });
}
