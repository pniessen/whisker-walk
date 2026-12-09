// POCKET AND THE SNOW, Snowville's bonus story (a lazy chunk on the place story host, docs/story-host.md; the design is episode C of
// docs/superpowers/specs/2026-12-09-bonus-episodes-design.md). Pocket, a shy hare, has never come out for anyone: the only way she knows is a
// game, hide and be found. ONE STAGE A CALENDAR DAY: the burrow, the pond, the snowman, the fox cub, and then it is the cat's turn to hide.
// The keepsake is the Hare's Scarf. Saved in Snowville's own story record, `snowville` (the one new record id: save format 10); nothing in it
// speaks (no toast), nothing is lost, nothing can be failed for good. Behind ?pocket=1 (pocketflag.js); ?pocketday=1 makes every walk a new
// day, for builders.
import { createPocketScene } from './scene.js';
import { dayStamp, pocketDayAlways, stageDue, cleanBit, CUB_MET } from './rules.js';
import { createBurrow, createPond, createSnowman, createCub, createHerTurn } from './rounds.js';
import { pocketCue } from './cue.js';
import { BURROW, EARS_POND, EARS_SNOWMAN, CUB_HOME, SIT_PAIR } from './spots.js';
import { createGlimpse } from '../park/glimpse.js';
import { createIdle, PERK_FOR, TROT_M } from '../park/help.js';
import { cuesOn } from '../../cues.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y: number, z: number }} At */
/** @typedef {{ host: StoryHost, S: ReturnType<typeof createPocketScene>, cat: import('three').Object3D, stalking: () => boolean, scare: () => void, complete: () => void }} Ctx */
export const AWARD = 'Pocket and the Snow';
const MAKE = [createBurrow, createPond, createSnowman, createCub, createHerTurn];
const GLIMPSE_AT = [BURROW, EARS_POND, EARS_SNOWMAN, CUB_HOME, SIT_PAIR.pocket];

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ player?: { speed?: number, stalking?: boolean, inputActive?: boolean }, camera?: import('three').Camera, haptics?: { play?(kind: string): void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createPocketScene(host);
  const today = dayStamp();
  const rec0 = host.record();
  let no = stageDue(rec0, today, pocketDayAlways());
  let open = no >= 0;
  let scared = false, glimpsed = false;
  const cued = cuesOn(); // (?cues=1: the shared marks and ladder replace the glints and the idle help)
  const eye = createGlimpse(/** @type {never} */ (walk), host.reducedMotion);
  const idler = createIdle();

  function complete() {
    if (no < 0) return;
    const s = no;
    if (!scared && cleanBit(s)) host.setFlags(cleanBit(s));
    if (s === 3 && stage && /** @type {{ met?: boolean }} */ (stage).met) host.setFlags(CUB_MET);
    host.setSlot(0, today);
    host.advance(s + 1);
    if (s === 4) { host.keep(0); host.setSlot(1, 1); host.finish(AWARD); }
    S.sparkle({ x: host.cat.position.x, y: 1, z: host.cat.position.z }, 0xffffff, 14);
    S.sparkle({ x: host.cat.position.x, y: 1, z: host.cat.position.z }, 0xff9fc8, 8);
    stage = null;
    no = -1;
    open = false;
    S.pocket.show(false); S.cub.show(false);
    S.sync(host.step(), false);
  }
  /** @type {Ctx} */
  const c = { host, S, cat: host.cat, stalking: () => walk.player?.stalking === true, scare() { scared = true; }, complete };
  /** @type {{ update(dt: number, p: At, sp: number): void, targets?(): { x: number, z: number }[], found?: boolean, met?: boolean, state?: string } | null} */
  let stage = null;
  S.sync(host.step(), open);
  if (open) stage = MAKE[no](c);

  function help(/** @type {number} */ dt, /** @type {number} */ t, /** @type {At} */ p, /** @type {number} */ sp) {
    const ss = /** @type {{ notice?: unknown, autoTrot?: unknown }} */ (host.session);
    const todo = idler.step(dt, !!stage, sp, walk.player?.inputActive === true);
    if (todo === 'none') return;
    const marks = stage?.targets?.() ?? [];
    const at = marks.length ? marks[0] : BURROW;
    if (todo === 'perk') ss.notice = { at: { x: at.x, y: 0.4, z: at.z }, until: t + PERK_FOR, kind: 'perk' };
    else if (!ss.autoTrot) ss.autoTrot = { to: { x: at.x, z: at.z }, left: TROT_M };
  }

  const live = {
    ownItems: true,
    targets: () => stage?.targets?.() ?? [],
    update(/** @type {number} */ dt, /** @type {number} */ t, /** @type {At} */ p) {
      const sp = walk.player?.speed ?? 0;
      if (!glimpsed) { // the change of the day, seen as it happens
        glimpsed = true;
        if (open && !host.resumed && !cued) { const g = GLIMPSE_AT[no]; eye.start({ x: g.x, y: 0.5, z: g.z }); }
        if (open) walk.haptics?.play?.('tap');
      }
      S.update(dt);
      stage?.update(dt, p, sp);
      S.glint(cued ? [] : stage?.targets?.() ?? [], p);
      if (!cued) help(dt, t, p, sp);
    },
    afterCamera(/** @type {number} */ dt) { eye.afterCamera(dt, host.cat.position); },
    prompt: () => null,
    cue: () => pocketCue({ no, stage }),
    interact() {},
    meow() {}, // (asking: the help is the idle ladder's and the cue marks'; Pocket does not answer a call)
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
