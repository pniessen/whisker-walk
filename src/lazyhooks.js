// Two things start-up code does only inside a walk, filled in by game/walkreach.js (a lazy file, in every walk's chunk), to keep start-up small.
// Until it has arrived: a thing put down rests on the ground, and a 'lift' prompt does only what happens there.
export const hooks = {
  /** The height a thing put down at (x, z) rests at (carryables.js). @type {(scene: import('three').Object3D | null | undefined, x: number, z: number, base: number, skip: import('three').Object3D[]) => number} */
  rest: (_scene, _x, _z, base) => base,
  /** E on a 'lift' prompt (game/interactactions.js). @type {(session: any, t: { x?: number, y?: number, z?: number, then?: () => void }, player: any, jump: (session: any, from: any, to: any) => void, voice: () => void) => void} */
  lift: (_session, t) => t.then?.(),
};
