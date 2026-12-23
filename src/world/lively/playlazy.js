// The door to the playthings kit: the only part of it a world's stage carries. It imports nothing; the kit (its data, meshes, answers
// and sound: playshape.js, playkinds.js, playact.js, playsound.js, play.js) is one lazy chunk, fetched when the walk starts. Until it is
// here the world's own life runs alone; then the playthings join it, their solids and seats joining the walk's lists (joinedPlaythings).

/** @typedef {import('./play.js').Life} Life */

/** The world's life with the plan's playthings added once their chunk is here. `ready` settles when it is (tests wait on it). */
export function lazyPlaythings(/** @type {Life} */ life, /** @type {Parameters<typeof import('./play.js').joinedPlaythings>[1]} */ plan, /** @type {Parameters<typeof import('./play.js').joinedPlaythings>[2]} */ ctx, /** @type {import('three').Material} */ mat, /** @type {{ x: number, z: number, r: number }[]} */ colliders) {
  /** @type {Life} */
  let cur = life;
  let gone = false;
  const ready = import('./play.js').then((m) => { if (!gone) cur = m.joinedPlaythings(life, plan, ctx, mat, colliders); }, () => {});
  /** @type {Life & { ready: Promise<void> }} */
  const own = {
    ready,
    update: (dt, t, pos, camera, s) => cur.update?.(dt, t, pos, camera, s),
    promptAt: (c) => cur.promptAt?.(c) ?? null,
    interact: () => cur.interact?.(),
    second: (c, s) => cur.second?.(c, s),
    dispose() { gone = true; cur.dispose?.(); },
  };
  // a proxy, not a copy: what the world's own life gains later (a lazy chunk's natureStats) or computes live (a getter such as gateDown) still reads through
  /** @type {(k: string | symbol) => object} */
  const at = (k) => (k in own ? own : life);
  // reads, writes and `in` go to the lively handles first, else to the world's own life (the other traps are left to the target, to stay under the arches stage ceiling)
  /** @type {Record<string, (t: object, k: string | symbol, ...a: unknown[]) => unknown>} */
  const h = {};
  for (const f of ['get', 'set', 'defineProperty']) h[f] = (_, k, ...a) => /** @type {Function} */ (Reflect[/** @type {'get'} */ (f)])(at(k), k, ...a);
  return /** @type {Life & { ready: Promise<void> }} */ (new Proxy(life, /** @type {ProxyHandler<object>} */ (h)));
}
