// Greece ("Silverleaf") — slice 2 LIFE plan: where the goats, the live owl, the gulls and
// the optional tortoise stand or wander, and the one ambient sound the spec names. PURE
// DATA. Imports only the slice 1 plan file (src/world/greeceplan.js); never copies its
// numbers. North is -z, east is +x, metres. No THREE, no clock, no DOM, no Math.random.
// ASCII map (N up; the sea is the south edge):
//
//   N: the ridge and the temple terrace (nothing here lives)
//   THE THREAD GARDEN's bowl at its centre: the live owl perches on the Old Owl statue
//        here at dusk (its perch point is the centre the plan gives)
//   THE TUMBLE YARD: the optional tortoise's slow spot among the fallen drums
//   THE QUAY (z 32..40): the gulls stand at the quay's west and east ends, out of the
//        boat's boarding gap at its middle
//   THE OLIVE GROVE (-15..15, -2..20): five goats loose on the stone terraces between
//        the olive rows, each with a short two-point stroll
//   S: the spawn on the quay, the hill above
//
// Cultural care (spec section 2 is binding): no people anywhere — the cast is animals only;
// no named god, hero or monster; no Greek words, no real names; the temple is never named
// and holds no point here; no flag, no rings, no torch, no medals, no wreath, no coin; no
// altar, no offering, no prayer, no ritual as a mechanic; no climb or jump onto the temple,
// the porch roof or the columns (this file puts no point on any of them); no grave, no
// tomb reading (the Tumble Yard point is among fallen drums); no dark tone. Gulls, the
// live owl and the goats are scenery with a head turn: never hunted, never harmed. Saffron
// and the three jobs (spec sections 7 and 8) are slice 3; this file invents no story or
// words. The tortoise is the spec's optional stretch cast (section 13), kept out of the
// jobs. The echo (the stage's centre mark, the top-row answer) and the boat's stops are
// code, not points: the spec lists them under slice 2 but they are actions and timings on
// structures slice 1 already places (the stage at AMPH's bottom, the boat at BOAT).
import {
  QUAY, BOAT, COVE, AMPH, TUMBLE_YARD, MAZE,
} from './greeceplan.js';

const freeze = Object.freeze;

// ---- The goats: five loose on the stone terraces of the grove, scenery with a head turn (spec sections 5 and 9: 4 to 6; 5 is my pick), each a spot plus a short two-point stroll (spec section 6's rest-of-verbs and slice table) ----
/** The goats: each { spot: { x, z }, route: [{ x, z }] } is a resting spot and a short stroll on the grove's terraces. { x, z } metres. */
export const GOATS = freeze([
  freeze({
    spot: freeze({ x: -6, z: 14 }), // a terrace south of the grove's middle, a step off the spine
    route: freeze([ // her short stroll between the olive rows
      freeze({ x: -9, z: 16 }),
      freeze({ x: -3, z: 17 }),
    ]),
  }),
  freeze({
    spot: freeze({ x: 8, z: 12 }), // a terrace on the grove's east side, clear of the press house
    route: freeze([
      freeze({ x: 10, z: 15 }),
    ]),
  }),
  freeze({
    spot: freeze({ x: -10, z: 4 }), // a terrace by the grove's west edge, near the west fork
    route: freeze([
      freeze({ x: -12, z: 6 }),
    ]),
  }),
  freeze({
    spot: freeze({ x: 4, z: 0 }), // a terrace at the grove's north edge, by the wide steps
    route: freeze([
      freeze({ x: 6, z: 2 }),
    ]),
  }),
  freeze({
    spot: freeze({ x: -12, z: 10 }), // a terrace by the grove's west-middle, the quietest row
    route: freeze([
      freeze({ x: -14, z: 12 }),
    ]),
  }),
]);
// ---- The live owl: it sits on the Old Owl statue at the maze's centre at dusk and flies a short hop when she meows near (spec sections 6.4 and 9); its perch is the centre the plan gives, and the hop is a scenery flutter in slice 2 code ----
/** The live owl's perch: the Old Owl statue at the maze's round stone bowl, where the spec says the live owl sits at dusk. { x, z } metres. */
export const OWL = freeze({ x: MAZE.bowlAt.x, z: MAZE.bowlAt.z });
// ---- The gulls: scenery with a head turn at the harbour (spec section 9), standing at the quay's two ends, out of the boat's boarding gap at the quay's middle; never hunted, never harmed ----
/** The gulls' standing spots: one at the quay's west end and one at its east end, both inside the quay band and clear of the boat's gap. { x, z } metres. */
export const GULLS = freeze([
  freeze({ x: -20, z: 36 }), // the quay's west end, between the spawn and the cove, a step inside the quay
  freeze({ x: 16, z: 36 }), // the quay's east end, between the spawn and the hamlet, a step inside the quay
]);
// ---- The optional tortoise (spec section 13's stretch cast): one slow tortoise on the Tumble Yard, a reason to look, never a game; its spot is among the fallen drums, clear of every drum's collider ----
/** The tortoise's spot: the Tumble Yard's floor by the drums, where a child can look down without it moving. { x, z } metres. */
export const TORTOISE = freeze({ x: -38, z: -32 });
// ---- Ambient sound: the cicadas (spec section 9 names them via the existing ambient helpers); one spot in the grove's silver leaves, where the sound belongs ----
/** The ambient sound spots: the cicadas in the grove, by its west row. { x, z } metres. */
export const SOUND_SPOTS = freeze([
  freeze({ x: -8, z: 6 }), // the cicadas in the olive rows, by the grove's west edge
]);
// ---- Counts the spec names: goats 4 to 6 (5 is my pick), one live owl, gulls (the Docks' kind: 2 stands), 1 optional tortoise ----
export const LIFE_COUNTS = freeze({ goats: 5, owls: 1, gullStands: 2, tortoises: 1 });
