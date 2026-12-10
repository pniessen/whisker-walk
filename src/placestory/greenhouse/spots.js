// THE MOONFLOWER: where things stand in the Greenhouse's spawn court (metres; x east, z south). All on open gravel and grass, clear of
// the lamps, the bench, the signpost and the fountain (a contract row checks them against the area's colliders).
/** @typedef {{ x: number, z: number }} Pt */
export const BUD = Object.freeze({ x: -3.9, z: 22.4 });
/** Teasel's place by the bud, and where she starts on the first day, curled up. */
export const BY_BUD = Object.freeze({ x: -3.0, z: 22.9 });
export const START = Object.freeze({ x: 4, z: 29.5 });
/** The way she leads on day 1, in order, ending by the bud. */
export const WAYS = Object.freeze([{ x: 2.4, z: 26.8 }, { x: 0.4, z: 24.4 }, { x: -1.7, z: 23.2 }, BY_BUD].map((p) => Object.freeze(p)));
export const CAN_AT = Object.freeze({ x: -1, z: 25.4 });
/** The fluffs: caught in the two lamp baskets and on the signpost's board; `land` is where each falls to. */
export const FLUFFS = Object.freeze([
  { x: -5.5, z: 26.5, y: 2.3, land: { x: -4.9, z: 25.3 } },
  { x: 5.5, z: 26.5, y: 2.3, land: { x: 4.9, z: 25.3 } },
  { x: 0, z: 34.6, y: 2.0, land: { x: 0.9, z: 33.3 } },
].map((f) => Object.freeze(f)));
export const R = Object.freeze({ lead: 4.5, wait: 4, can: 2.2, pour: 2.3, knock: 2.6, sit: 3.2 });
