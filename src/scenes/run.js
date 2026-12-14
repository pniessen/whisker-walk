// When a place's scenes play (docs/superpowers/specs/2026-12-12-cutscenes-design.md, sections 2 and 3.3). The story host (host.js)
// makes one of these per walk when ?scenes=1 is on and the place has scene data. The opening plays once the walk has run for a
// moment with the story not started; the ending plays the moment the story is finished (host.finish). Seen is session-only (seen.js):
// nothing is saved (the save step is slice 2's, waiting on the owner). Stories alone only: the host calls dispose() on a second cat.
import { markSeen, isSeen } from './seen.js';
import { validateScene } from './validate.js';
import { note } from '../diagnostics.js';

const OPEN_AFTER = 2.0; // s of walk before an opening: the story card is up by then (a choice; the design's question 3 says "after the card")

/**
 * @param {{ scenes: import('../types/placestory.d.ts').Scene[], place: string, session: Record<string, unknown>, reducedMotion: boolean, camera: unknown, hudRoot?: HTMLElement | null }} opts
 */
export function createSceneRun({ scenes, place, session, reducedMotion, camera, hudRoot }) {
  /** @type {{ update: (dt: number) => void, afterCamera: (dt: number) => void, dispose: () => void, readonly active: boolean } | null} */
  let player = null;
  let starting = false;
  let alive = true;
  let openTried = false;
  let endPending = false;

  const mine = scenes.filter((s) => s && s.place === place);

  /** Seen for this session, or an opening the story has already passed (no replay on top of a story under way: design 3.3). */
  const seen = (/** @type {import('../types/placestory.d.ts').Scene} */ s, /** @type {{ step?: number, done?: number }} */ rec) => isSeen(s.id) || (s.when === 'open' && ((rec.step ?? 0) > 0 || rec.done === 1));

  function start(/** @type {import('../types/placestory.d.ts').Scene} */ scene) {
    const bad = validateScene(scene);
    if (bad.length) { note('scene', new Error(`${scene.id}: ${bad.join('; ')}`)); return; }
    starting = true;
    import('./player.js').then((m) => {
      starting = false;
      if (!alive) return;
      player = m.createScenePlayer({
        scene,
        world: { camera: /** @type {import('three').Camera} */ (/** @type {unknown} */ (camera)) },
        host: { session, reducedMotion },
        hudRoot: hudRoot ?? /** @type {HTMLElement} */ (globalThis.document?.getElementById?.('hud') ?? globalThis.document?.body),
        onDone: () => { player = null; markSeen(scene.id); },
      });
    }, (err) => { starting = false; note('scene', err); });
  }

  return {
    /** Each frame: the playing scene advances, or the next one that is due starts. t is the walk's time. */
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ step?: number, done?: number }} */ rec) {
      if (!alive) return;
      if (player) { player.update(dt); return; }
      if (starting) return;
      if (endPending) {
        endPending = false;
        const e = mine.find((s) => s.when === 'end' && !isSeen(s.id));
        if (e) start(e);
        return;
      }
      if (!openTried && t >= OPEN_AFTER) {
        openTried = true;
        const o = mine.find((s) => s.when === 'open' && !seen(s, rec));
        if (o) start(o);
      }
    },
    /** The story has just been finished: its ending is due, and plays on the next frame. */
    ended() { endPending = true; },
    /** A scene is playing: the camera is the scene's, and the story's own camera writes wait. */
    get busy() { return !!player?.active; },
    afterCamera(/** @type {number} */ dt) { player?.afterCamera(dt); },
    /** The walk ends, or a second cat joins: the scene ends at once, through its own end path. */
    dispose() {
      alive = false;
      endPending = false;
      try { player?.dispose(); } catch (err) { note('scene', err); }
      player = null;
    },
  };
}
