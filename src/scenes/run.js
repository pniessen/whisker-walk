// When a place's scenes play (docs/superpowers/specs/2026-12-12-cutscenes-design.md, sections 2, 3.1 and 3.2). The story host (host.js)
// makes one of these per walk when ?scenes=1 is on and the place has scene data. The opening plays once the walk has run for a
// moment with the story not started; the ending plays the moment the story is finished (host.finish). A scene that finishes (played
// to the end, or skipped) is seen: its bit is written to the story's record (onSeen, slice 2) and marked for this session (seen.js).
// A replay ("Watch again", scenesflag.js takeReplay) plays once, marks nothing and writes nothing. Stories alone only: the host calls
// dispose() on a second cat.
import { markSeen, isSeen } from './seen.js';
import { validateScene } from './validate.js';
import { note } from '../diagnostics.js';

const bitSet = (/** @type {{ seen?: number }} */ rec, /** @type {{ bit: number }} */ s) => ((rec.seen ?? 0) & (1 << s.bit)) !== 0; // her record's seen bit for the scene (docs/save-format.md)
const OPEN_AFTER = 2.0; // s of walk before an opening: the story card is up by then (a choice; the design's question 3 says "after the card")

/**
 * @param {{ scenes: import('../types/placestory.d.ts').Scene[], place: string, session: Record<string, unknown>, reducedMotion: boolean, camera: unknown, hudRoot?: HTMLElement | null, replay?: string | null, onSeen?: ((scene: import('../types/placestory.d.ts').Scene) => void) | null }} opts
 */
export function createSceneRun({ scenes, place, session, reducedMotion, camera, hudRoot, replay = null, onSeen = null }) {
  /** @type {{ update: (dt: number) => void, afterCamera: (dt: number) => void, dispose: () => void, readonly active: boolean } | null} */
  let player = null;
  let starting = false;
  let alive = true;
  let openTried = false;
  let endPending = false;
  let replayId = replay; // one-shot: the scene this walk watches again, if any

  const mine = scenes.filter((s) => s && s.place === place);

  /** Seen for this session, in the record, or an opening the story has already passed (no replay on top of a story under way: design 3.3). */
  const seen = (/** @type {import('../types/placestory.d.ts').Scene} */ s, /** @type {{ step?: number, done?: number, seen?: number }} */ rec) => isSeen(s.id) || bitSet(rec, s) || (s.when === 'open' && ((rec.step ?? 0) > 0 || rec.done === 1));

  function start(/** @type {import('../types/placestory.d.ts').Scene} */ scene, /** @type {boolean} */ watched = false) {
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
        onDone: () => {
          player = null;
          if (watched) return; // a replay marks nothing and writes nothing
          markSeen(scene.id);
          try { onSeen?.(scene); } catch (err) { note('scene', err); }
        },
      });
    }, (err) => { starting = false; note('scene', err); });
  }

  return {
    /** Each frame: the playing scene advances, or the next one that is due starts. t is the walk's time. */
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {{ step?: number, done?: number, seen?: number }} */ rec) {
      if (!alive) return;
      if (player) { player.update(dt); return; }
      if (starting) return;
      if (replayId && t >= OPEN_AFTER) {
        const id = replayId;
        replayId = null;
        openTried = true; // (a replay is this walk's scene: no opening on top of it)
        const r = mine.find((s) => s.id === id);
        if (r) start(r, true);
        return;
      }
      if (endPending) {
        endPending = false;
        const e = mine.find((s) => s.when === 'end' && !isSeen(s.id) && !bitSet(rec, s));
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
