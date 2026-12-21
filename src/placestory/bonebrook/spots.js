// DOTTIE FINDS HER HERD, the first half: where things stand (world/bonebrookplan.js: north is -z, the dig cliff north-west, the tent and the museum frame east, the pass north-east). Numbers only; the
// contract test floods the walk and checks each is free and reached.
import * as P from '../../world/bonebrookplan.js';
import { DIGBY } from '../../world/bonebrooklife.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Stage 1, The Bone Map: the glint in the dig cliff above the end of the dig path (the great skull is three metres west of it), the heap of dust she digs, and the museum frame.
export const GLINT = Object.freeze({ x: -14.2, z: -26.4, y: 1.3 }); // on the cliff face
export const DIG_SPOT = pt(-14.2, -25);
export const HEAP = pt(-14.2, -25.8); // the heap of dust, between her and the glint
export const SNIFF_R = 3.2; // metres from the glint: near enough to sniff the cliff and to dig
export const BONE_SPOT = pt(-13.1, -24.5); // where the toe bone lies once it is dug out
export const FRAME_REACH = 3.6; // metres from the frame's middle
export const TOE = Object.freeze({ x: P.FRAME.x - 0.8, y: 0.34, z: P.FRAME.z + 0.62 }); // where the toe bone clicks in (the front-left foot on the plinth)
/** The glow's way along the frame: from the toe to the end of the neck (the rod that waits for the skull). */
export const GLOW_WAY = Object.freeze([{ x: TOE.x, y: 0.6, z: TOE.z }, { x: P.FRAME.x - 0.8, y: 1.45, z: P.FRAME.z }, { x: P.FRAME.x + 0.2, y: 1.85, z: P.FRAME.z }, { x: P.FRAME.x - 1.1, y: 1.6, z: P.FRAME.z }, { x: P.FRAME.x - 1.95, y: 2.85, z: P.FRAME.z }]);

// Stage 2, Big Footprints: the ten prints beside the north-east path (the plan's own), the tree Dottie hides behind, her hiding place behind it and where she steps out.
export const PRINTS = P.FOOTPRINTS;
export const PRINT_R = 2.3; // metres: near a print lights it
export const TREE = Object.freeze({ x: 22.6, z: -23.2, r: 0.75, trunk: 4.4 });
export const TREE_NEAR = 8.5; // she is "near the tree" (the waiting counts) within this many metres of the trunk
export const HIDE = Object.freeze({ x: 26.2, z: -24.4, yaw: -Math.PI / 2 }); // Dottie's middle while she hides: facing west, a little north of the tree's line, her head bowed behind its skirt of leaves (it rises beside the trunk)
export const OUT = Object.freeze({ x: 23.7, z: -25.6, yaw: -1.95 }); // where she steps out to: north of the tree, her head turned to the cat
export const SHADOW_FROM = pt(17.4, -26.4);
export const SHADOW_TO = pt(21.4, -24.2);
/** Digby's look: toward the cliff, the frame and the first footprint. */
export const DIGBY_LOOKS = Object.freeze({ cliff: pt(GLINT.x, GLINT.z), frame: pt(P.FRAME.x, P.FRAME.z), prints: pt(PRINTS[0].x, PRINTS[0].z), tent: pt(DIGBY.x - 3, DIGBY.z) });
