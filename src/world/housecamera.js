// The ground the Old House hands the camera: the floors (houseplan.js houseFloorGround: no furniture tops) and, for a sunk room
// (the cellar), a pit. The rock rule alone (camzoom.js cameraClearFraction) only keeps the line to her head over the rim, so
// 2.9 to 4.4 m short of a wall the low camera went just over it, out above the lawn, and green ground filled the foot of the
// picture. While she is in a sunk room, a low camera stays over that room or its stair; a camera asked for high up (the
// dollhouse view steps, or looking down) may go as far out as it is high. Pure numbers; pit() allocates nothing.
import { OLD_HOUSE_PLAN, LAWN_Y, houseFloorGround } from './houseplan.js';

export const PIT_VIEW_Y = 1.3; // m over the lawn: a wanted camera no higher than this stays in the pit (the two near view steps)
export const PIT_SLOPE = 4; // metres it may go out past the pit for each metre it is asked above that

const within = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ;
const past = (/** @type {{ minX: number, maxX: number, minZ: number, maxZ: number }} */ r, /** @type {number} */ x, /** @type {number} */ z) => Math.hypot(Math.max(r.minX - x, 0, x - r.maxX), Math.max(r.minZ - z, 0, z - r.maxZ));

// The sunk rooms, each with the open ground it joins: itself and the stairs down to it.
function pitsOf(plan) {
  const levelY = (/** @type {string} */ id) => plan.levels.find((l) => l.id === id).y;
  return plan.rooms.filter((r) => levelY(r.level) < LAWN_Y).map((room) => ({
    room,
    open: [room, ...plan.stairs.filter((s) => s.to === room.id || s.from === room.id).map((s) => {
      const hx = s.z0 === s.z1 ? 0 : s.width / 2;
      const hz = s.z0 === s.z1 ? s.width / 2 : 0;
      return { minX: Math.min(s.x0, s.x1) - hx, maxX: Math.max(s.x0, s.x1) + hx, minZ: Math.min(s.z0, s.z1) - hz, maxZ: Math.max(s.z0, s.z1) + hz };
    })],
  }));
}

export function houseCameraGround(plan = OLD_HOUSE_PLAN) {
  const pits = pitsOf(plan);
  return Object.freeze({
    ...houseFloorGround(plan),
    // Is (x, z) outside the pit she is in, for a camera that looks from `look` and wants to be `wantedY` high?
    pit(/** @type {{ x: number, y: number, z: number }} */ look, /** @type {number} */ wantedY, /** @type {number} */ x, /** @type {number} */ z) {
      for (let i = 0; i < pits.length; i++) {
        const { room, open } = pits[i];
        if (!(look.y < LAWN_Y) || !within(room, look.x, look.z)) continue;
        const over = Math.max(0, wantedY - LAWN_Y - PIT_VIEW_Y) * PIT_SLOPE;
        for (let k = 0; k < open.length; k++) if (past(open[k], x, z) <= over) return false;
        return true;
      }
      return false;
    },
  });
}
