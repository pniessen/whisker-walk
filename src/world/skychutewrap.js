// Skyreach's parachute beside the place's own life (off with ?skychute=0, src/skychuteflag.js). With the switch off the life is returned untouched and nothing of the
// parachute is fetched; with it on the stage (skychutestage.js, a lazy chunk: no start-up growth) is fetched on the first frame and made on the next.
//   * Its prompt is read first (the third cloud and the toys sit where the life offers nothing), then the life's; E goes to whichever showed the prompt.
//   * Cat two: the couch reaches her rider through `life.skate.second` (src/coop/seats.js loads src/coop/seatskate.js for a life that has `skate`), so src/coop is not edited.
import { skychuteOn } from '../skychuteflag.js';

/** @typedef {{ update?: Function, promptAt?: (p: unknown) => unknown, interact?: () => unknown, dispose?: () => void, skate?: unknown }} HostLife */

/**
 * @template {HostLife} T
 * @param {import('./skychutestage.js').StageCtx} ctx the place's life context
 * @param {T} life the place's own
 * @returns {T}
 */
export function withSkychute(ctx, life) {
  if (!skychuteOn() || !ctx?.scene || !ctx.player) return life;
  /** @type {ReturnType<typeof import('./skychutestage.js').createSkychuteStage> | null} */ let stage = null;
  /** @type {typeof import('./skychutestage.js') | null} */ let module = null;
  let asked = false, gone = false, mineShown = false;
  const own = /** @type {{ second?: (host: unknown) => unknown } | null | undefined} */ (Object.getOwnPropertyDescriptor(life, 'skate') ? life.skate : null);
  const mine = {
    skychuteReady: () => module !== null,
    get skychute() { return stage; },
    /** Cat two's rider (src/coop/seatskate.js asks for it by this name). */
    get skate() {
      return { second: (/** @type {import('../types/coop.js').SeatHost} */ host) => stage?.second(host) ?? own?.second?.(host) ?? null };
    },
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {unknown} */ catPos, /** @type {unknown} */ camera, /** @type {unknown} */ session) {
      life.update?.(dt, t, catPos, camera, session);
      if (gone) return;
      if (!asked) { asked = true; import('./skychutestage.js').then((m) => { module = m; }).catch((err) => { console.warn('the parachute did not load', err); }); }
      if (!module || !session) return;
      if (!stage) stage = module.createSkychuteStage(ctx);
      stage.update(dt, t, /** @type {{ position: { y: number } }} */ (camera), /** @type {Parameters<typeof stage.update>[3]} */ (session));
    },
    promptAt(/** @type {unknown} */ p) {
      const line = stage?.promptAt(/** @type {{ x: number, z: number } | null} */ (p)) ?? null;
      mineShown = !!line;
      return line ?? life.promptAt?.(p) ?? null;
    },
    interact() { return mineShown ? stage?.interact() ?? null : life.interact?.() ?? null; },
    dispose() { gone = true; stage?.dispose(); stage = null; life.dispose?.(); },
  };
  return /** @type {T} */ (Object.defineProperties({}, { ...Object.getOwnPropertyDescriptors(life), ...Object.getOwnPropertyDescriptors(mine) }));
}
