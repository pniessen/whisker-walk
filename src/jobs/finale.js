// PLACE JOBS: THE END OF A JOB, AND AFTER (lazy jobs chunk; live.js drives it). An ending with a `stay` (stay.js) gets a held camera shot (any key skips) and is not
// taken down when the job ends: keeperOf() carries it, ticking, until the walk ends.
import { createGlimpseLive } from './glimpselive.js';
/** @typedef {{ update?: (dt: number) => unknown, dispose?: () => void, stay?: ReturnType<typeof import('./stay.js').stayWith> }} Ending */
/** @typedef {{ update: () => void, dispose?: () => void }} Crowd */

const SHOT_GRACE = 0.6; // the key she was still pressing as she arrived does not skip the shot

// The held shot on the helped ones, or null: never in a split screen, on a walk that shows no glimpses, or without a camera and a page.
export function sceneShot(/** @type {Ending | null} */ ending, /** @type {{ camera?: import('three').Camera | null, hudRoot?: HTMLElement, split?: boolean, skipGlimpse?: boolean }} */ ctx, /** @type {{ glimpseHold?: boolean }} */ session, /** @type {() => void} */ onDone) {
  const stay = ending?.stay, s = stay?.shot;
  if (!stay || !s || ctx.split || ctx.skipGlimpse || !ctx.camera || !ctx.hudRoot) return null;
  return createGlimpseLive({ camera: ctx.camera, hudRoot: ctx.hudRoot, caption: false, stops: [s, s, s, s], reduced: stay.reduced, total: stay.seconds, still: stay.seconds, grace: SHOT_GRACE, session, onDone });
}

export function disposeEnding(/** @type {Ending | null | undefined} */ ending) {
  try { ending?.dispose?.(); } finally { ending?.stay?.dispose(); }
}

// A job's life after its last step: the ending is taken down as it always was, or, with a stay, everyone is carried (ticking) until the walk ends.
// cast: the job's makeCast; what the ending adopted is moved out of it, so the job's own dispose no longer takes them down.
export function createAfterJob(/** @type {unknown} */ camera, /** @type {((where: string, err: unknown) => void) | undefined} */ note) {
  let stayed = /** @type {Ending | null} */ (null), held = /** @type {{ dispose?: () => void }[]} */ ([]), people = /** @type {Crowd | null} */ (null), gone = false;
  const safe = (/** @type {() => void} */ f) => { try { f(); } catch (err) { note?.('job', err); } };
  const dispose = () => {
    if (gone) return;
    gone = true;
    safe(() => disposeEnding(stayed));
    for (const a of held.splice(0)) safe(() => a.dispose?.());
    safe(() => people?.dispose?.());
  };
  const keeper = {
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) {
      if (gone) return;
      try { stayed?.stay?.idle(dt, cat); if (people && camera) people.update(); } catch (err) { note?.('job', err); dispose(); }
    },
    dispose,
  };
  return {
    end(/** @type {Ending | null} */ ending, /** @type {{ all: { dispose?: () => void }[], dispose: () => void }} */ cast) {
      if (!ending?.stay) { disposeEnding(ending); cast.dispose(); return; }
      ending.stay.settle();
      stayed = ending;
      held = cast.all.splice(0);
    },
    update(/** @type {number} */ dt, /** @type {{ x: number, z: number } | null | undefined} */ cat) { if (stayed) keeper.update(dt, cat); },
    // handed on (jobs/notice.js) before the finished job is disposed: -> { update(dt, catPos), dispose() } or null; the job's people factory goes with them
    take(/** @type {Crowd | null} */ crowd) {
      if (!stayed || gone || people) return null;
      people = crowd ?? { update() {} };
      return keeper;
    },
    // the job is disposed: what was not handed on goes with it
    drop() { if (!people) dispose(); },
  };
}
