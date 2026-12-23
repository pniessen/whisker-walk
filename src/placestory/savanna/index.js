// ZURI AND THE DUST STORM, Sunset Savanna's story (a lazy chunk on the place story host, docs/story-host.md; the design is slice 3 of docs/superpowers/specs/2026-12-09-sunset-savanna-design.md).
// Zuri, a lion cub, hides in the grass: creep up on her, climb the kopje together, then a dust storm fills the plain and the cat brings the herd home by Zuri's glow. The storm
// ends in a golden hour. WALK-SCOPED: nothing is saved (no record is written, no step, no keepsake), so the story plays again on every walk; nothing is lost and nobody is hurt or chased.
// On for everyone, ?savanna=0 turns it off (savannaflag.js; hook.js storyRow). The beats are beats.js, the rules rules.js, the drawing scene.js.
import { createSavannaScene } from './scene.js';
import { createSneak, createClimb, createStorm } from './beats.js';
import { BEAT, beatAfter } from './rules.js';
import { savannaCue } from './cue.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y?: number, z: number }} At */

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { speed?: number, stalking?: boolean }, audio?: { trill?: (v?: number, p?: number) => void, findChime?: () => void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createSavannaScene(host);
  const c = { host, S, audio: walk.audio };
  const cued = host.marks; // (?cues=1: the shared marks and ladder replace the glints)
  let beat = /** @type {number} */ (BEAT.SNEAK);
  /** @type {{ update(dt: number, p: At, sp: number, stalking: boolean): void, targets?(): { x: number, z: number, h?: number }[], found?: boolean, roared?: boolean, home?: boolean, golden?: boolean, phase?: string, waiting?: { x: number, z: number } | null }} */
  let stage = createSneak(c);

  function enter(/** @type {number} */ next) {
    beat = next;
    if (next === BEAT.CLIMB) stage = createClimb(c);
    else if (next === BEAT.STORM) stage = createStorm(c);
  }
  const live = {
    ownItems: true,
    targets: () => stage.targets?.() ?? [],
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      const sp = walk.player?.speed ?? 0, stalking = walk.player?.stalking === true;
      const cat = { x: p.x, y: host.cat.position.y, z: p.z };
      stage.update(dt, cat, sp, stalking);
      const next = beatAfter(beat, { found: stage.found === true, roared: stage.roared === true, home: stage.home === true });
      if (next !== beat) enter(next);
      S.update(dt, p);
      S.glint(cued ? [] : stage.targets?.() ?? [], p);
    },
    prompt: () => null,
    cue: () => savannaCue({ beat, stage }),
    interact() {},
    meow() {}, // (calling: the help is the cue marks' and the glints'; Zuri does not answer a call)
    dispose() {
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get stage() { return stage; },
    get beat() { return beat; },
    get scene() { return S; },
  };
  running.now = live;
  return live;
}

export const story = { start };
