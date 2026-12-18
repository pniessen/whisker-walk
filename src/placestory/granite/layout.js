// Where Granite Valley's story things are, in the world's coordinates (graniteplan.js, graniteliveplan.js). Numbers only; the contract test floods the walk and checks each is free and reached.
import * as P from '../../world/graniteplan.js';
import * as L from '../../world/graniteliveplan.js';

const pt = (/** @type {number} */ x, /** @type {number} */ z) => Object.freeze({ x, z });

// Stage 1, The Latch: the life's own gag (it asks the latch, the plate and Bramwell); the story watches it run. She lifts the latch at the locker.
export const LATCH = L.LATCH;
// Stage 2, Hay on the Pillow: three bundles Tuft stacked by the nap rock, to the pikas' own hay box
export const HAY_SPOTS = Object.freeze([pt(-30.2, 11.5), pt(-29.5, 8.2), pt(-26, 7.6)]);
export const HAY_BOX = pt(L.HAY_BOX.x, L.HAY_BOX.z);
export const HAY_REACH = 1.9;
// Stage 3, Fish for Two: three ripples in the falls pool, the basket on the bank, and the camp where Wick shares the trout
export const RIPPLES = Object.freeze([pt(14.5, -28.5), pt(18.5, -27.5), pt(21.5, -29.5)]);
export const RIPPLE_R = 1.8;
export const BASKET_AT = pt(20.5, -23.5);
export const SUPPER = pt(-22.4, 12.2);
export const SUPPER_REACH = 1.8;
// Stage 4, The Fire Falls Picnic: the lookout, the Pulley Pantry's rope and the picnic cloth
export const LOOKOUT = P.LOOKOUT;
export const LOOKOUT_R = 3;
export const ROPE = pt(L.GADGETS.pulley.top.x, L.GADGETS.pulley.top.z);
export const ROPE_REACH = 2.6;
export const CLOTH = L.PICNIC.cloth;
export const PICNIC_SECONDS = 9; // the picnic; then Bramwell lies down with the pikas on him
export const NAP_SECONDS = 7;
