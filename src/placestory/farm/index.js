// GAFFER'S ROUND-UP, the Farm's bonus story (a lazy chunk on the place story host, docs/story-host.md; the design is episode A of
// docs/superpowers/specs/2026-12-09-bonus-episodes-design.md). The hens are out of the run and Gaffer, the old sheepdog, cannot run
// after them: she is his legs, ONE STAGE A CALENDAR DAY: plug the gap, herd four hens home, fetch the fifth from the hay stack, and
// the round-up. The keepsake is the Shepherd's Bell. Saved in the Farm's ordinary story record (rules.js: no save change); nothing
// in it speaks (no toast), nothing is lost, nothing can be failed for good. Behind ?roundup=1 (roundupflag.js); ?roundupday=1 makes
// every walk a new day, for builders.
import { createFarmScene } from './scene.js';
import { dayStamp, roundupDayAlways, stageDue, cleanBit } from './rules.js';
import { createGapWork, createRound, ROUND } from './rounds.js';
import { roundupCue } from './cue.js';
import { GAP, GATE, STACK } from './spots.js';
import { createGlimpse } from '../park/glimpse.js';
import { createIdle, PERK_FOR, TROT_M } from '../park/help.js';
import { cuesOn } from '../../cues.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ host: StoryHost, S: ReturnType<typeof createFarmScene>, cat: import('three').Object3D, stalking: () => boolean, scare: () => void, complete: () => void }} Ctx */
export const AWARD = 'Gaffer’s Round-up';
/** @type {{ x: number, z: number }[]} */
const NONE = [];

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { speed?: number, stalking?: boolean, inputActive?: boolean }, camera?: import('three').Camera, haptics?: { play?(kind: string): void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createFarmScene(host);
  const today = dayStamp();
  const rec0 = host.record();
  let no = stageDue(rec0, today, roundupDayAlways());
  let open = no >= 0;
  let scared = false, glimpsed = false;
  const cued = cuesOn(); // (?cues=1: the shared marks and ladder replace the glints and the idle help)
  const eye = createGlimpse(/** @type {never} */ (walk), host.reducedMotion);
  const idler = createIdle();

  function complete() {
    if (no < 0) return;
    const s = no;
    if (!scared && cleanBit(s)) host.setFlags(cleanBit(s));
    host.setSlot(0, today);
    host.advance(s + 1);
    if (s === 3) { host.keep(0); host.setSlot(1, 1); host.finish(AWARD); }
    S.sparkle({ x: GATE.x + 1, y: 1, z: GATE.z }, 0xffffff, 14);
    S.sparkle({ x: GATE.x + 1, y: 1, z: GATE.z }, 0xff9fc8, 8);
    stage = null;
    no = -1;
    open = false;
    S.sync(host.step(), host.record().flags, false);
  }
  /** @type {Ctx} */
  const c = { host, S, cat: host.cat, stalking: () => walk.player?.stalking === true, scare() { scared = true; }, complete };
  /** @type {{ update(dt: number, p: At, sp: number): void, targets?(): { x: number, z: number }[], prompt?(p: At): string | null, interact?(): void, meow?(p: At): void, perched?: boolean, remaining?: number } | null} */
  let stage = null;
  S.sync(host.step(), host.record().flags, open);
  if (open) stage = no === 0 ? createGapWork(c) : createRound(c, /** @type {never} */ (ROUND[/** @type {1 | 2 | 3} */ (no)]));

  function help(/** @type {number} */ dt, /** @type {number} */ t, /** @type {At} */ p, /** @type {number} */ sp) {
    const ss = /** @type {{ notice?: unknown, autoTrot?: unknown }} */ (host.session);
    const todo = idler.step(dt, !!stage, sp, walk.player?.inputActive === true);
    if (todo === 'none') return;
    const marks = stage?.targets?.() ?? NONE;
    const at = marks.length ? marks.reduce((a, b) => (Math.hypot(a.x - p.x, a.z - p.z) <= Math.hypot(b.x - p.x, b.z - p.z) ? a : b)) : GAP;
    if (todo === 'perk') ss.notice = { at: { x: at.x, y: 0.4, z: at.z }, until: t + PERK_FOR, kind: 'perk' };
    else if (!ss.autoTrot) ss.autoTrot = { to: { x: at.x, z: at.z }, left: TROT_M };
  }

  /** What cue.js is asked with, filled anew each frame. */
  const asked = { no, stage, held: /** @type {string | null} */ (null) };
  const live = {
    ownItems: true,
    targets: () => stage?.targets?.() ?? NONE,
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {At} */ p) {
      const sp = walk.player?.speed ?? 0;
      if (!glimpsed) { // the change of the day, seen as it happens
        glimpsed = true;
        const mark = open && !host.resumed && !cued ? (no === 0 ? { x: GAP.x, y: 0.5, z: GAP.z } : no === 2 ? { x: STACK.x, y: 1.4, z: STACK.z } : { x: GATE.x - 4, y: 0.5, z: GATE.z }) : null;
        if (mark) eye.start(mark);
        if (open) walk.haptics?.play?.('tap');
      }
      S.update(dt);
      stage?.update(dt, p, sp);
      S.glint(cued ? NONE : stage?.targets?.() ?? NONE, p);
      if (!cued) help(dt, t, p, sp);
    },
    afterCamera(/** @type {number} */ dt) { eye.afterCamera(dt, host.cat.position); },
    prompt: (/** @type {At} */ p) => stage?.prompt?.(p) ?? null,
    cue() {
      asked.no = no; asked.stage = stage; asked.held = host.holding();
      return roundupCue(asked, host.cat.position);
    },
    interact() { stage?.interact?.(); },
    meow(/** @type {At} */ p) {
      stage?.meow?.(p); // (a meow on the Farm: Gaffer barks and the nearest loose hen turns toward the gate)
    },
    dispose() {
      eye.stop();
      S.dispose();
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get stage() { return stage; },
    get stageNo() { return no; },
    get scene() { return S; },
    get open() { return open; },
    get scared() { return scared; },
  };
  running.now = live;
  return live;
}

export const story = { start };
