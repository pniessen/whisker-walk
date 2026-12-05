// The part of the Long Dry every chapter shares (docs/superpowers/plans/2026-12-05-long-dry.md): whether it is due on this walk,
// the hush on intruders and border fights while a chapter is open, the help ladder and the clue she keeps by touching it.
// Lazy: only the chapter chunks import it. Nothing of src/jobs/ may come in here (it would pull the jobs core into every story).
import { dueOn, dryNow, clueBit } from './rules.js';
import { coop } from '../../coopseam.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('../../types/placestory.js').StoryLive} StoryLive */
/** @typedef {{ update(...args: unknown[]): void, current?: () => unknown, uiShowing?: unknown }} Rig */

// Quiet while a chapter is open: no new intruder, no border patrol, no fight offered, and no stand-still sniff (its paw prints
// and tip would show beside the story's own; game/autosniff.js waits from its last one). Each system's update is wrapped on the
// session object and put back. apply() may be called every frame: it takes what has been built since, and skips the walk's
// frozen stand-ins and a fight already under way. An intruder already crossing is left to finish its route.
/** @param {object} session */
export function createHush(session) {
  const taken = /** @type {Map<Rig, { was: Rig['update'], now: Rig['update'] }>} */ (new Map());
  const systems = () => /** @type {Record<string, Rig | undefined>} */ (/** @type {unknown} */ (session));
  return {
    apply() {
      const s = systems();
      const times = /** @type {{ autoSniffAt?: number, walkTime?: number }} */ (session);
      times.autoSniffAt = times.walkTime ?? 0;
      for (const rig of [s.intruders, s.rival, s.clanFight]) {
        if (!rig || taken.has(rig) || Object.isFrozen(rig) || rig.uiShowing) continue;
        const was = rig.update;
        const now = rig === s.intruders ? (/** @type {unknown[]} */ ...args) => { if (rig.current?.()) was.apply(rig, args); } : () => {};
        rig.update = now;
        taken.set(rig, { was, now });
      }
    },
    restore() {
      for (const [rig, { was, now }] of taken) if (rig.update === now) rig.update = was;
      taken.clear();
    },
  };
}

// The help ladder: nothing while she is getting on; after a while without progress the clan cat's ears turn that way (1), then
// it takes a few steps (2), then a scent trail (3). The chapter draws each level.
export function createLadder({ ears = 25, steps = 45, scent = 70 } = {}) {
  let t = 0;
  const level = () => (t >= scent ? 3 : t >= steps ? 2 : t >= ears ? 1 : 0);
  return {
    get level() { return level(); },
    update(/** @type {number} */ dt) { if (dt > 0) t += dt; return level(); },
    progress() { t = 0; },
  };
}

// A territory's clue lying in the world: near enough, one touch keeps it for good and it is gone.
/** @param {StoryHost} host @param {{ territory: string, mesh: import('three').Object3D, x: number, z: number, reach?: number }} at */
export function createClue(host, { territory, mesh, x, z, reach = 0.8 }) {
  const bit = clueBit(territory);
  mesh.position.set(x, host.ground.y(x, z), z);
  mesh.visible = !host.hasFlags(bit);
  host.add(mesh);
  const near = (/** @type {{ x: number, z: number }} */ p) => mesh.visible && Math.hypot(p.x - x, p.z - z) < reach;
  return {
    near,
    take() {
      if (!mesh.visible || !host.setFlags(bit)) return false;
      mesh.visible = false;
      return true;
    },
  };
}

// One territory's story module. `build` is the chapter itself, run when something is due here; until one is written the story
// shows its card and changes nothing. `look` draws the low water, on every walk while the water is low (or while `lookNow` says). With nothing due and
// full water the story does not start (the place's usual card, ordinary clan play). A chapter that is told says over(): the
// hush goes then, the cats it made stay.
/** @typedef {{ show(on: boolean): void }} Look */
/** @param {string} territory @param {(host: StoryHost, due: import('./rules.js').Due) => (StoryLive & { over?(): boolean }) | null} [build] @param {(host: StoryHost) => Look} [look] @returns {import('../../types/placestory.js').PlaceStory} */
export function createChapter(territory, build, look, lookNow = dryNow) {
  return {
    start(host) {
      const mine = host.progression.state.clanPick?.mine;
      const due = dueOn(territory, host.record(), mine);
      const low = !!look && lookNow(territory, host.record(), mine);
      if (!due && !low) return null;
      const water = low ? look?.(host) : null;
      const live = due && build ? build(host, due) : null;
      if (!live && !water) return {};
      const hush = live ? createHush(host.session) : null;
      let gone = false;
      const quiet = () => { if (live?.over?.()) hush?.restore(); else hush?.apply(); };
      // The walk builds its intruders and patrol just after it starts its story, in the same tick: hush them before the first frame.
      queueMicrotask(() => { if (!gone && !coop.two) quiet(); });
      return {
        ...live,
        update(dt, t, catPos) { water?.show(true); live?.update?.(dt, t, catPos); quiet(); },
        settled() { quiet(); live?.settled?.(); },
        paused() { hush?.restore(); water?.show(false); live?.paused?.(); },
        dispose() { gone = true; hush?.restore(); water?.show(false); live?.dispose?.(); },
      };
    },
  };
}
