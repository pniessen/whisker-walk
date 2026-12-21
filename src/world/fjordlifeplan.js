// Fjord Harbour, slice 2 LIFE plan: where each creature stands or wanders, and the ambient sound spots.
// PURE DATA. Imports only the slice 1 plan (fjordharbourplan.js); never copies its numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
//
//   N ---------------------------------------------------------------------- S
//   |  Thread Fall's pool (18.4, 17): the dipper on its stones (16.4, 19.6)
//   |  east shore path x 18, z 30..45: two gulls stroll it
//   |  racks (17, 21, 25; 52): a gull sits on each crossbar     boathouse (-22, 52): the otter keeps its door
//   S ---------------------------------------------------------------------- S
//
// Cultural care (spec section 2 is binding): the village is made up and the cast is animals only (gulls, a dipper, an otter). No people, no herd animals, no real culture's symbols, no real names or
// writing, no words at all. Nothing here is frightening or harmful: the gulls sit and watch (the raid, the tide routes, the seal on a skerry and the otter's rowing are later slices).
import { RACKS, JETTY, THREAD_FALL, CURTAIN_LEDGE, NARROWS, FJORDHARBOUR_POIS } from './fjordharbourplan.js';
const freeze = Object.freeze;
const pt = (/** @type {number} */ x, /** @type {number} */ z) => freeze({ x, z });

// ---- Gulls: one on each drying rack's crossbar (the ground spot is under it; `perch` is the bar's height), two strolling the east shore path ----
/** The crossbar's top, metres (fjordstageb.js draws it at 2.15, 0.14 thick). */
export const RACK_BAR_Y = 2.22;
/** Perched gulls: the spot on the ground under the bird, 1.1 m along the bar from the rack's centre so it is clear of the rack's collider. */
export const RACK_GULLS = freeze(Array.from({ length: RACKS.count }, (_, i) => freeze({ spot: pt(RACKS.minX + 2 + i * 4 + (i % 2 ? 1.1 : -1.1), RACKS.minZ + 3), perch: RACK_BAR_Y })));
/** Shore gulls: a spot on the east shore path and a short stroll along it. */
export const SHORE_GULLS = freeze([
  freeze({ spot: pt(18, 40), route: freeze([pt(18, 37.5), pt(18, 35)]) }),
  freeze({ spot: pt(18, 33), route: freeze([pt(18, 35), pt(18, 37)]) }),
]);

// ---- The dipper: a small dark bird that bobs on the stones by Thread Fall's pool ----
export const DIPPER = freeze({ spot: pt(16.4, 19.6), route: freeze([pt(17.2, 18.6), pt(16, 18.2)]) });

// ---- The otter by the boathouse door: broad, slow, a red neckerchief; she coils rope and watches the water ----
export const OTTER = freeze({ spot: pt(-16.8, 54.8), route: freeze([pt(-14, 53.9), pt(-11, 53.9)]) });

// ---- Ambient sound: EXISTING layers only (wind, the water lap, gulls: audioambient.js, 'fjord'); no new sound file ----
/** `kind` names the existing layer each spot lights. All five stand where she can walk (the plan's points of interest or on its paths). */
export const SOUND_SPOTS = freeze([
  freeze({ kind: 'water', ...pt(JETTY.x, JETTY.z + 2.5) }), // the lap at the jetty's land end (on the spine path)
  freeze({ kind: 'gull', ...pt(RACKS.minX + 6, RACKS.minZ + 1.5) }), // the gulls over the racks
  freeze({ kind: 'water', ...pt(THREAD_FALL.x, THREAD_FALL.z) }), // Thread Fall's lookout: the thin fall
  freeze({ kind: 'wind', ...pt(FJORDHARBOUR_POIS[5].x, NARROWS.z) }), // Echo Narrows on the west bank: the wind between the walls
  freeze({ kind: 'water', ...pt(CURTAIN_LEDGE.x, CURTAIN_LEDGE.z) }), // behind Curtain Fall: the sheet's roar
]);

export const LIFE_COUNTS = freeze({ rackGulls: RACKS.count, shoreGulls: SHORE_GULLS.length, dippers: 1, otters: 1 });
/** Every ground point the life stands on or walks to (spots, routes, sound spots), for the contract. The rack gulls' perches are in the air over their spot. */
export const LIFE_POINTS = freeze([
  ...RACK_GULLS.map((g) => g.spot), ...SHORE_GULLS.flatMap((g) => [g.spot, ...g.route]), DIPPER.spot, ...DIPPER.route, OTTER.spot, ...OTTER.route, ...SOUND_SPOTS,
]);
