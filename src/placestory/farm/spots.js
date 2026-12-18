// Where things stand on the Farm for Gaffer's Round-up (world/farm.js: the hen run (-22..-12.5, -11..-3) with its gateway on the east
// side at z -7, the kennel front (-13.7, 13.2), the barn (0, -15) 12 by 9, the hay stack at (3.2, -9.95) two bales high, the farmhouse
// (-20, 8), the well (-6.5, 7), the pond (-29, 32)). The Farm is flat; none of its fences has a collider.
export const GATE = Object.freeze({ x: -12.5, z: -7 }); // the run's gateway
export const GAP = Object.freeze({ x: -17, z: -3 }); // the hole in the south netting
export const GAFFER = Object.freeze({ x: -13.7, z: 13.2 }); // his kennel front: he lies there and barks toward the run
export const STACK = Object.freeze({ x: 3.2, z: -9.95, y: 1.8 }); // the top of the hay stack
export const TUFTS = Object.freeze([{ x: 1.9, z: -8.5 }, { x: 4.1, z: -8.3 }, { x: 5.9, z: -8.1 }]); // straw by the bales
/** Where the loose hens start, by day: the day-2 four, the day-4 five. */
export const LOOSE = Object.freeze({
  2: Object.freeze([{ x: -6, z: -5 }, { x: -4, z: -9 }, { x: -8.5, z: -1 }, { x: -3, z: -2.5 }]),
  4: Object.freeze([{ x: -5, z: -1 }, { x: -7.5, z: -5 }, { x: -2.5, z: -6 }, { x: -9, z: 1.5 }, { x: -4, z: 3 }]),
});
export const LAST_DOWN = Object.freeze({ x: 3.2, z: -8.7 }); // where the stack's hen lands
/** Where each hen settles inside the run. */
export const RUN_SPOTS = Object.freeze([{ x: -15.5, z: -9.5 }, { x: -14.8, z: -4.6 }, { x: -20, z: -4.5 }, { x: -20.3, z: -9.8 }, { x: -14.3, z: -6.4 }]);
export const HEN_LOOKS = Object.freeze([0xb5683a, 0xf2ede2, 0x8f8a84, 0x4a3f3a, 0xd9a860]);
/** Round things and boxes a hen must never hop into: [x, z, r]; and the rectangles [minX, maxX, minZ, maxZ]. */
export const KEEP_OUT = Object.freeze([[-20, 8, 5], [-6.5, 7, 1.2], [-13.7, 13.2, 1.5], [-29, 32, 9], [17, -6, 4], [17, 3.5, 4], [17, 12.5, 4]]);
export const KEEP_BOX = Object.freeze([[-7, 7, -20, -10.2], [-22.6, -12.1, -11.6, -2.4], [1.8, 6.8, -10.9, -9]]); // the barn, the run's netting, the hay bales
export const BOUNDS = Object.freeze({ minX: -43, maxX: 43, minZ: -43, maxZ: 49 });
