// THE BLACKBIRDS' TREE, the Park's story (a lazy chunk on the place story host, docs/story-host.md; the design is Part B of
// docs/superpowers/specs/2026-12-07-next-arcs-design.md). A blackbird pair builds in the oak by the fountain; she keeps the nest
// safe through a season, ONE STAGE A CALENDAR DAY: the pair, the nest, the magpie, the chicks, the fledglings, the first flight.
// After that the blackbirds are the Park's guide. It is saved in the Park's ordinary story record (rules.js: no save change), and
// nothing in it speaks: no toast, no new button, nothing dies or is lost. ?nestday=1 makes every walk a new day, for builders.
import { createParkScene } from './scene.js';
import { STEP, dayStamp, daysSince, nestDayAlways, stageDue, cleanBit, nestLook } from './rules.js';
import { OAK, NEST, GATE, SONG } from './spots.js';
import { createNotice, createNestWork } from './nestwork.js';
import { createMagpieStage } from './magpiestage.js';
import { createChicks } from './chicks.js';
import { createHerd } from './herd.js';
import { createFlight } from './flight.js';
import { createGuides } from './guides.js';
import { createGlimpse, glimpseMark } from './glimpse.js';
import { NO_MARKS } from './stage.js';
import { parkCue } from './cue.js';
import { cuesOn } from '../../cues.js';
import { aimFor, createIdle, thirdAsk, cardHint, HINT, PERK_FOR, TROT_M } from './help.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {{ x: number, y: number, z: number }} At */
export const AWARD = 'The Blackbirds’ Tree';
const ASK_R = 12; // a meow this near the oak is heard
const ASK_WINDOW = 60;
const THOUGHT_S = 3.5;
const THOUGHT_OF = /** @type {Record<number, string>} */ ({ 1: 'twig', 2: 'magpie', 3: 'egg', 4: 'egg', 5: 'egg' });
const dist = (/** @type {{ x: number, z: number }} */ a, /** @type {{ x: number, z: number }} */ b) => Math.hypot(a.x - b.x, a.z - b.z);

/** The story running on this walk (for the tests). */
export const running = { now: /** @type {ReturnType<typeof start> | null} */ (null) };

/** @param {StoryHost} host */
export function start(host) {
  const walk = /** @type {{ audio?: { trill?: (v?: number, p?: number) => void, cluck?: (v?: number, p?: number) => void }, player?: { speed?: number, stalking?: boolean, inputActive?: boolean, viewYaw?: () => number }, hud?: { setToastHold?(on: boolean): void }, camera?: import('three').Camera, haptics?: { play?(kind: string): void } }} */ (/** @type {unknown} */ (host.walk));
  const S = createParkScene(host);
  const today = dayStamp();
  const rec0 = host.record();
  let no = stageDue(rec0, today, nestDayAlways());
  let open = no >= 0;
  let scared = false, holding = false, clock = 0, glimpsed = false;
  const eye = createGlimpse(walk, host.reducedMotion);
  const idler = createIdle();
  let asks = /** @type {number[]} */ ([]);
  let thought = 0, hinted = -1; // (hinted: the stage whose card line has been said; slow meows keep the count at three)
  const cued = cuesOn(); // (?cues=1: the shared marks and ladder replace the glints, the day's glimpse and the idle help)
  const card = (/** @type {string} */ text) => { cardHint.text = text; /** @type {{ storyCard?: { open(): void } }} */ (host.session).storyCard?.open(); cardHint.text = ''; };
  const away = daysSince(rec0.slot[0], today);

  function complete() {
    if (no < 0) return;
    const s = no;
    if (!scared && cleanBit(s)) host.setFlags(cleanBit(s));
    host.setSlot(0, today);
    host.advance(s + 1);
    if (s === 5) { host.keep(0); host.setSlot(1, 1); host.finish(AWARD); }
    stage?.dispose?.();
    stage = null;
    no = -1;
    open = false;
    S.sync(host.step(), host.record().flags, false, false);
    S.nest.sync(nestLook(host.step(), host.record().flags, false));
  }
  /** @type {import('./stage.js').Ctx} */
  const c = { host, S, cat: host.cat, audio: walk.audio, stalking: () => walk.player?.stalking === true, scare() { scared = true; }, complete };
  const make = [createNotice, createNestWork, createMagpieStage, createChicks, createHerd, createFlight];
  S.sync(host.step(), host.record().flags, open);
  let stage = /** @type {import('./stage.js').Stage | null} */ (open ? make[no](c) : null);
  const guides = host.isDone() || host.step() >= STEP.FLOWN ? createGuides(c) : null;
  // she has been away two days or more: the cock sings near the gate and flies ahead to the oak
  let fetch = !open ? 0 : host.step() >= 1 && away >= 2 ? 2.4 : 0;
  if (fetch) { S.cock.place(GATE); S.rest.set(S.cock, 'sing'); }
  const hold = (/** @type {boolean} */ on) => { if (on !== holding) { holding = on; walk.hud?.setToastHold?.(on); } };

  // The idle help: her cat's ears turn to the next thing after 30 s, and after 75 s she trots a few metres that way, once.
  function help(/** @type {number} */ dt, /** @type {number} */ t, /** @type {At} */ p, /** @type {number} */ sp) {
    const ss = /** @type {{ notice?: unknown, autoTrot?: unknown }} */ (host.session);
    const todo = idler.step(dt, !!stage, sp, walk.player?.inputActive === true);
    if (todo === 'none') return;
    const at = aimFor(no, stage?.targets?.() ?? [], p);
    if (todo === 'perk') ss.notice = { at: { x: at.x, y: 0.4 + (at.h ?? 0), z: at.z }, until: t + PERK_FOR, kind: 'perk' };
    else if (!ss.autoTrot) ss.autoTrot = { to: { x: at.x, z: at.z }, left: TROT_M };
  }

  const cueNow = { no, stage, held: /** @type {string | null} */ (null), magpie: /** @type {{ x: number, z: number } | null} */ (null) }; // parkCue's input, reused each frame
  const live = {
    ownItems: true,
    targets: () => stage?.targets?.() ?? NO_MARKS,
    update(/** @type {number} */ dt, /** @type {number} */ _t, /** @type {At} */ p) {
      clock += dt;
      const sp = walk.player?.speed ?? 0;
      const d = dist(p, OAK);
      if (!glimpsed) { // the change of the day, seen as it happens
        glimpsed = true;
        const mark = open && !host.resumed && !cued ? glimpseMark(no) : null;
        if (mark) eye.start(mark); // (a short ease to the day's new thing; not under reduced motion)
        if (open) walk.haptics?.play?.('tap'); // the day's stage has appeared
        if (open && host.step() === STEP.NEST) S.pop(S.nest.eggs);
        if (open && host.step() >= STEP.MET) S.sparkle({ x: NEST.x, y: NEST.y + 0.3, z: NEST.z }, 0xfff2b0, 8);
      }
      if (fetch > 0) { fetch -= dt; if (fetch <= 0) S.cock.fly(SONG, 3, 1.2); }
      S.update(dt, d);
      stage?.update(dt, p, sp);
      guides?.update(dt, p);
      S.glint(cued ? NO_MARKS : stage?.targets?.() ?? NO_MARKS, p);
      hold(!!stage && d < 22);
      if (!cued) help(dt, _t, p, sp);
      if (thought > 0) {
        thought -= dt;
        const h = S.hen.group.position;
        S.thought.position.set(h.x, h.y + 0.95, h.z);
        S.thought.rotation.y += dt * 1.5;
        if (thought <= 0) S.thought.visible = false;
      }
    },
    afterCamera(/** @type {number} */ dt) { eye.afterCamera(dt, host.cat.position); },
    prompt: (/** @type {At} */ p) => stage?.prompt?.(p) ?? null,
    cue() {
      cueNow.no = no; cueNow.stage = stage; cueNow.held = host.holding(); cueNow.magpie = S.magpie.group.visible ? S.magpie.group.position : null;
      return parkCue(cueNow, host.cat.position, card);
    },
    interact() { stage?.interact?.(); },
    // Asking: a meow near the oak, the hen chinks; a second within a minute, a picture thought over her.
    meow(/** @type {At} */ p) {
      if (no < 0 || dist(p, OAK) > ASK_R) return;
      asks = asks.filter((t) => clock - t < ASK_WINDOW);
      asks.push(clock);
      S.voice.chink(dist(p, OAK));
      const icon = S.icons[THOUGHT_OF[no]];
      if (!cued && hinted !== no && thirdAsk(asks) && HINT[no]) card(HINT[(hinted = no)]); // the third: one line on the story card, once a stage (?cues=1: the ladder's, on the second)
      if (asks.length >= 2 && icon) {
        for (const o of Object.values(S.icons)) o.visible = o === icon;
        S.thought.visible = true;
        thought = THOUGHT_S;
      }
    },
    dispose() {
      stage?.dispose?.();
      guides?.dispose();
      eye.stop();
      cardHint.text = '';
      S.dispose();
      walk.hud?.setToastHold?.(false);
      if (running.now === live) running.now = null;
    },
    // (for the tests)
    get stage() { return stage; },
    get stageNo() { return no; },
    get scene() { return S; },
    get guides() { return guides; },
    get open() { return open; },
    get scared() { return scared; },
  };
  running.now = live;
  return live;
}

export const story = { start };
