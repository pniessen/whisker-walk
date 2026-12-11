// What start-up code does only inside a walk, filled in by game/walkreach.js (a lazy file, in every walk's chunk), to keep start-up small.
// Until it has arrived: a thing put down rests on the ground, a 'lift' prompt does only what happens there, and E with nothing to do does not hop.
export const hooks = {
  /** The height a thing put down at (x, z) rests at (carryables.js). @type {(scene: import('three').Object3D | null | undefined, x: number, z: number, base: number, skip: import('three').Object3D[]) => number} */
  rest: (_scene, _x, _z, base) => base,
  /** Where a thing put down toward (x, z) lands (game/interactcarry.js). @type {typeof import('./game/walkreach.js').dropSpot} */
  spot: (_session, _item, x, z) => ({ x, z }),
  /** E on a 'lift' prompt (game/interactactions.js). @type {typeof import('./game/walkreach.js').liftCat} */
  lift: (_session, t) => t.then?.(),
  /** What E says where the jump button would make a move, or null (game/interactprompts.js). @type {typeof import('./game/walkreach.js').moveLine} */
  move: () => null,
  /** E with no prompt (game/interactactions.js): whether she hopped. @type {typeof import('./game/walkreach.js').hopIfAny} */
  hop: () => false,
};
