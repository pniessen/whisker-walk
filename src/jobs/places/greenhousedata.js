// =============================================================================
// PLACE JOBS, THE GREENHOUSE: WHERE THINGS ARE (lazy jobs chunk only). Pure numbers: no THREE, no imports. x east, z south; north is -z.
// Read with src/world/greenhouseplan.js (the court, the fountain, the potting bench, the shed and its roof stack, the Palm House, the fern island) and test/jobsgreenhouse.test.js, which
// holds every number here equal to the world's own and walks every point. The whole garden is flat (y 0) but the shed roof, the bench, the hedge and the palm the bird perches on.
// =============================================================================
const P = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

export const SPAWN = P(0, 30); // the court, facing north to the Palm House

// THE SHED ROOF: where the bird sits in the gardener's straw hat. Three hops from the ground (greenhouseplan.js GREENHOUSE_PERCHES): the pot stack, the rain barrel, the roof. No skill.
export const ROOF = Object.freeze({ x: 29.5, z: 17, y: 2.4 });
export const STACK = Object.freeze({ x: 27.6, z: 20.5, y: 0.7 }); // the pot stack, the first hop
export const BARREL = Object.freeze({ x: 29.4, z: 19.4, y: 1.3 }); // the rain barrel, the second
export const STAIRS = Object.freeze([STACK, BARREL, ROOF]);
export const ROOF_WHERE = Object.freeze({ x: ROOF.x, z: ROOF.z, r: 1.6, y: ROOF.y });
export const ROOF_RETRY = P(26.2, 23.6); // down on the grass south-west of the pot stack
export const LISTEN_WHERE = Object.freeze({ x: 25.4, z: 23.4, r: 3.2 }); // on the lawn in front of the shed, by the gardener

// THE GARDENER (the world's one gardener, greenhousegardener.js, driven by the job: no second figure). She starts in the court near the spawn, hatless, and walks out toward the shed pointing up
// at the roof, waiting for the cat; once the bird has flown she walks back to the court, in a line from the Palm House's south door, and waves when the cat brings the hat.
export const GARDENER_FROM = P(5, 25);
export const GARDENER_WAIT = P(22.4, 24.8);
export const GARDENER_END = Object.freeze({ x: 4.6, z: 21, r: 2.2 }); // delivery spot, seen straight down the Palm House axis from the island (through the south door)
export const GARDENER_VIA = Object.freeze([P(13, 26), P(7.5, 18)]); // on her way from the shed to the door she passes south of the cold frames and the fountain
export const GARDENER_BACK = Object.freeze([P(7.5, 12)]); // and back out to the court she goes round the fountain's east side
export const GARDENER_DOOR = P(1.2, 1.8); // where she waits for the cat at the Palm House's south door: in view of the fern island straight through the 3 m gap, and the cat's way out
export const HALL_POINT = Object.freeze({ x: 0, y: 1.5, z: 0 }); // she points at the Palm House when the bird has gone there
export const GARDENER_SPEED = 1.5;
export const LEAD_FAR = 10; // m: the cat has fallen this far behind and she waits, looking back
export const LEAD_NEAR = 6;

// THE BIRD: one of the world's own five (the critter list, 'bird'), taken for the job and put back; it sits in the hat on the roof, chirping, then flutters hat in claws from perch to perch
// (the potting bench, the east hedge, the Palm House's south door, a palm) to the fern island's ring, where it lets the hat fall.
/** @type {readonly { x: number, z: number, y: number, stop?: number }[]} */
export const BIRD_PATH = Object.freeze([
  Object.freeze({ x: 28.2, z: 18, y: ROOF.y }), // on the roof's front edge (the lawn side), 1.6 m from the golden mouse that lies at its perch (greenhouseplan.js GREENHOUSE_GOLD), so it shows against the sky
  Object.freeze({ x: 21.2, z: 14, y: 1, stop: 1.4 }), // the potting bench's top (greenhouseplan.js POTTING: x 22, z 14, h 0.85)
  Object.freeze({ x: 12.4, z: 7.4, y: 1.2, stop: 1.6 }), // the east clipped hedge (1 m high)
  Object.freeze({ x: 3.2, z: 3.2, y: 2.1 }),
  Object.freeze({ x: 0.4, z: 1.2, y: 2.3, stop: 1.2 }), // hovering at the south door (a 3 m gap at x 0, z 0)
  Object.freeze({ x: 4.8, z: -9, y: 3.3, stop: 1.6 }), // a palm of the hall, up in its fronds
  Object.freeze({ x: 0, z: -7.8, y: 0.5 }), // the fern island's ring
]);
export const BIRD_HOME = BIRD_PATH[0];
export const BIRD_SPEED = 2.2;
export const BIRD_SCALE = 3.2; // a bird body is 9 cm: it must read from across a lawn
export const HAT_SCALE = 2.2; // times the carried hat's own size
export const BIRD_END = BIRD_PATH[BIRD_PATH.length - 1];
export const FOLLOW_WHERE = Object.freeze({ x: BIRD_END.x, z: BIRD_END.z, r: 2 });
export const FOLLOW_RETRY = P(24.4, 23.4);
export const HAT_AT = P(0, -6.5); // where the hat falls: in the open, in front of the island's south side (the palms and tree ferns are clear of it)
// The look when the flight ends (greenhouseacts.js landLook): from the open floor west of the island, between its palm and the monstera, one view of the hat landing by the island's
// south side with the bird on the ring (and the cat, come in from the east palm, beyond them) and, to the left, the gardener waving in the south door, where the hat goes next.
export const LAND_VIEW = Object.freeze({ x: -4, y: 2.6, z: -7.2, lookX: 1.6, lookY: 0.4, lookZ: -3.3 });

// How high the bird flies at (x, z): along the path, a blend of the two stops either side, with a little arc on a long leg. Pure.
export function heightAt(/** @type {number} */ x, /** @type {number} */ z, path = BIRD_PATH) {
  let best = { d: Infinity, y: path[0].y };
  for (let i = 0; i + 1 < path.length; i++) {
    const a = path[i], b = path[i + 1], dx = b.x - a.x, dz = b.z - a.z, len2 = dx * dx + dz * dz || 1;
    const u = Math.min(1, Math.max(0, ((x - a.x) * dx + (z - a.z) * dz) / len2));
    const d = Math.hypot(x - (a.x + dx * u), z - (a.z + dz * u));
    if (d < best.d) best = { d, y: a.y + (b.y - a.y) * u + (Math.sqrt(len2) > 6 ? 0.45 * Math.sin(Math.PI * u) : 0) };
  }
  return best.y;
}

export const GLIMPSE = Object.freeze([
  Object.freeze({ x: 19, y: 3.4, z: 26, lookX: ROOF.x, lookY: 2.9, lookZ: ROOF.z }), // the bird in the hat on the shed roof
  Object.freeze({ x: 11, y: 2.6, z: 14, lookX: GARDENER_END.x, lookY: 1.5, lookZ: GARDENER_END.z }), // the court where the hat goes
]);
