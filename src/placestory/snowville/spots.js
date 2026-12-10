// Where things stand in Snowville for Pocket and the Snow (world/snowvilleplan.js: north is -z; the burrow in the fir wood (-8, -26), the pond
// (-24, -10) r 8, the snowman (4, 18), the brazier (4.5, 31) with the fox cub asleep at (6.4, 32.4), the Great Fir's foot (8, -30)).
// Pocket only ever hops between the fixed points below: never into the pond, never off the map.
export const BURROW = Object.freeze({ x: -8, z: -26 });
export const EARS_POND = Object.freeze({ x: -15.2, z: -6.2 }); // day 2: ears over a drift on the pond's east bank
export const EARS_SNOWMAN = Object.freeze({ x: 3.6, z: 15.8 }); // day 3: behind the snowman (the north side, as she comes up the lane from the gate court)
export const DRIFT = Object.freeze({ x: 1.7, z: 15.2, r: 1.5, h: 0.8 }); // the drift she hops up (the snowman's side, as the design has it)
export const HIDE_CUB = Object.freeze({ x: -6.5, z: 27 }); // day 4: Pocket hides well away from the cub
export const CUB_HOME = Object.freeze({ x: 6.4, z: 32.4 }); // the cub wakes where it sleeps (snowvillecritters.js FOX)
export const FIR = Object.freeze({ x: 8, z: -30 }); // day 5: the Great Fir's foot, where she hides
export const SIT_PAIR = Object.freeze({ pocket: Object.freeze({ x: 1.5, z: -20 }), cub: Object.freeze({ x: 3.2, z: -19 }) }); // day 5: where they sit, looking for her
export const PRINTS = Object.freeze(Array.from({ length: 8 }, (_, i) => {
  const t = (i + 1) / 9;
  return Object.freeze({ x: BURROW.x + (EARS_POND.x - BURROW.x) * t + (i % 2 ? 0.25 : -0.25), z: BURROW.z + (EARS_POND.z - BURROW.z) * t });
}));
