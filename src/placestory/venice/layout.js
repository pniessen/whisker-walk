// Where Venice S3 story things are, in the world's coordinates (veniceplan.js).
import * as P from '../../world/veniceplan.js';

const freeze = Object.freeze;
const pt = (/** @type {number} */ x, /** @type {number} */ z) => freeze({ x, z });

// Day 1: The lamps to light along the quay (three, chosen daily from the plan's lamp positions)
export const LAMPS = P.LAMPS.slice(0, 3); // the first three lamps in the plan
export const LAMP_LISTEN = pt(0, 20); // by the square's south landing where she arrives
export const LAMP_LISTEN_R = 2;
export const LAMP_R = 1.6;

// Day 2: The pigeon well (the story uses the job's well and pigeon positions)
export const WELL = pt(8.5, -3.6); // at the column where pigeons sit
export const WELL_R = 1.4;
export const PIGEON_CATCHER_SPOT = pt(8.5, -3.6); // where she sits to watch pigeons

// Day 3: The glass workshop (from the plan)
export const WORKSHOP = P.WORKSHOP; // at the glassmaker's door
export const WORKSHOP_R = 1.8;
export const GLASS_BELL_SPOT = pt(WORKSHOP.x - 2, WORKSHOP.z); // where the bell cools

// Day 4: The bell hook at the square landing and gondola
export const BELL_HOOK = pt(16.9, -17); // the lamp hook becomes the bell hook
export const BELL_HOOK_R = 1.6;
export const GONDOLA_START = pt(5, 10); // south quay landing for the ride
export const GONDOLA_START_R = 2.2;

// Baffo the bell-keeper cat sits here (story beats 1 and 4)
export const BAFFO_SPOT_D1 = pt(16.9, -17); // at the empty bell hook day 1
export const BAFFO_SPOT_D4 = pt(16.9, -17); // same spot day 4 to ring the new bell
export const BAFFO_R = 1.2;

export const STORY_BEAT_VIEWS = freeze([
  // Day 1: Quiet Landing
  { x: 0, y: 2, z: 20, lookX: 16.9, lookY: 0.8, lookZ: -17 },
  // Day 2: Pigeon Square
  { x: 8.5, y: 2, z: 10, lookX: 8.5, lookY: 0.5, lookZ: -3.6 },
  // Day 3: Glass Bell
  { x: 25, y: 2.5, z: -10, lookX: GLASS_BELL_SPOT.x, lookY: 1, lookZ: GLASS_BELL_SPOT.z },
  // Day 4: Lamp Boats
  { x: 10, y: 2, z: 5, lookX: 5, lookY: 0.8, lookZ: 10 },
]);

// S5a: High water (the tide moment, board laying, boots keepsake)
export const BAFFO_SPOT_S5A = pt(-10.5, -15); // by the tower's foot
export const BAFFO_S5A_R = 1.6;
export const BOARD_HEAP = pt(-10.5, -15); // by Baffo
export const BOARD_HEAP_R = 2;
// Three board gaps along the mirror path (tower to well, two toward café)
export const BOARD_GAPS = freeze([
  pt(-8, -15), // gap 1: tower to well
  pt(-5, -15), // gap 2: toward café
  pt(-2, -15), // gap 3: toward café
]);
export const BOARD_GAP_R = 1;
export const BOOT_BOX = pt(0, -26); // café step
export const BOOT_BOX_R = 1.6;
export const MIRROR_LOOK = pt(0, -15); // the mirror itself
