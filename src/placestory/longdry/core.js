// The part of the Long Dry every chapter shares (docs/superpowers/plans/2026-12-05-long-dry.md): whether it is due on this walk,
// the hush on intruders and border fights while a chapter is open, the help ladder and the clue she keeps by touching it.
// Lazy: only the chapter chunks import it. Nothing of src/jobs/ may come in here (it would pull the jobs core into every story).
import { dueOn, dryNow, clueBit } from './rules.js';
import { longDryNext } from './nextwords.js';
import { tellSoFar } from './sofar.js';
import { createDeepHelp } from './deep.js';
import { coop } from '../../coopseam.js';
import { storedRank } from '../../catranks.js';
import { walkedCatId } from '../../walkedcat.js';
import { herNameNow } from './hername.js';

/** @typedef {import('../../types/placestory.js').StoryHost} StoryHost */
/** @typedef {import('../../types/placestory.js').StoryLive} StoryLive */
/** @typedef {{ update(...args: unknown[]): void, current?: () => unknown, uiShowing?: unknown }} Rig */
/** @typedef {{ autoSniffAt?: number, walkTime?: number, noseNextAt?: number, questTrailAt?: number, findNoseAt?: number, idleTime?: number }} Times */

// Quiet while a chapter is open: no new intruder, no border patrol, no fight offered, and no stand-still sniff (its paw prints
// and tip would show beside the story's own; game/autosniff.js waits from its last one). Each system's update is wrapped on the
// session object and put back. apply() may be called every frame: it takes what has been built since, and skips the walk's
// frozen stand-ins and a fight already under way. An intruder already crossing is left to finish its route.
const NO_NAP = 7.5; // seconds still: she may sit and wash, but not curl up asleep (game/avatar.js naps from 8)
// And no sighting is announced over the part's lines: not marked as seen, so it counts once the part is told.
/** @param {object} session @param {{ awardOnce(type: string, key: string, label: string): number }} [log] */
export function createHush(session, log) {
  let award = /** @type {{ was: NonNullable<typeof log>['awardOnce'], now: NonNullable<typeof log>['awardOnce'] } | null} */ (null);
  const taken = /** @type {Map<Rig, { was: Rig['update'], now: Rig['update'] }>} */ (new Map());
  const systems = () => /** @type {Record<string, Rig | undefined>} */ (/** @type {unknown} */ (session));
  return {
    apply() {
      const s = systems();
      const times = /** @type {Times} */ (session);
      times.autoSniffAt = times.walkTime ?? 0;
      if ((times.idleTime ?? 0) > NO_NAP) times.idleTime = NO_NAP;
      if (log?.awardOnce && !award) {
        const was = log.awardOnce;
        const now = (/** @type {string} */ type, /** @type {string} */ key, /** @type {string} */ label) => (type === 'critter' && key.startsWith('spot-') ? 0 : was.call(log, type, key, label));
        log.awardOnce = now;
        award = { was, now };
      }
      // nor the yellow trails to a treasure or a neighbour's lost thing (game/interactsenses.js), or to the walk's hidden find
      // (foundwear/live.js): only the story's own spots
      times.noseNextAt = times.questTrailAt = times.findNoseAt = Infinity;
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
      if (log && award && log.awardOnce === award.now) log.awardOnce = award.was;
      award = null;
      const times = /** @type {Times} */ (session);
      if (times.noseNextAt === Infinity) delete times.noseNextAt;
      if (times.questTrailAt === Infinity) delete times.questTrailAt;
      if (times.findNoseAt === Infinity) delete times.findNoseAt;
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

// A way she is meant to go, as points in order: how far along it the point nearest `p` lies, and the point that far along.
/** @param {readonly { x: number, z: number }[]} points */
export function createWay(points) {
  const lengths = points.slice(1).map((b, i) => Math.hypot(b.x - points[i].x, b.z - points[i].z));
  return {
    along(/** @type {{ x: number, z: number }} */ p) {
      let best = 0, near = Infinity, run = 0;
      lengths.forEach((len, i) => {
        const a = points[i], b = points[i + 1];
        const t = Math.min(1, Math.max(0, ((p.x - a.x) * (b.x - a.x) + (p.z - a.z) * (b.z - a.z)) / (len * len)));
        const d = Math.hypot(p.x - a.x - t * (b.x - a.x), p.z - a.z - t * (b.z - a.z));
        if (d < near) { near = d; best = run + t * len; }
        run += len;
      });
      return best;
    },
    pointAt(/** @type {number} */ s) {
      let left = s;
      for (let i = 0; i < lengths.length; i++) {
        if (left <= lengths[i]) {
          const a = points[i], b = points[i + 1], t = left / lengths[i];
          return { x: a.x + (b.x - a.x) * t, z: a.z + (b.z - a.z) * t };
        }
        left -= lengths[i];
      }
      return points[points.length - 1];
    },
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

const CLOSING_MAX = 30; // seconds: however long the screen keeps talking, a told part lets go
const linesUp = () => (globalThis.document?.getElementById?.('hud-toasts')?.children?.length ?? 0) > 0;

// One territory's story module. `build` is the chapter itself (her prologue or a visit), `later` what this place has of the
// saga's end (the Gathering, the dam, the ceremony), each run when it is due here; where none is written the story shows its card and changes
// nothing. `look` draws the low water, on every walk while the water is low (or while `lookNow` says). With nothing due and
// full water the story does not start (the place's usual card, ordinary clan play). A chapter that is told says over(): the
// hush goes then, the cats it made stay.
/** @typedef {{ show(on: boolean): void }} Look */
/** @typedef {(host: StoryHost, due: import('./rules.js').Due, look: never) => (StoryLive & { over?(): boolean, soFar?(): string[] | null }) | null} Build */
/** @param {string} territory @param {Build} [build] @param {(host: StoryHost) => Look} [look] @param {typeof dryNow} [lookNow] @param {{ gathering?: Build, dam?: Build, ceremony?: Build }} [later] @returns {import('../../types/placestory.js').PlaceStory} */
export function createChapter(territory, build, look, lookNow = dryNow, later = {}) {
  return {
    start(host) {
      tellSoFar(null);
      const mine = host.progression.state.clanPick?.mine;
      const due = dueOn(territory, host.record(), mine);
      const low = !!look && lookNow(territory, host.record(), mine);
      if (!due && !low && !longDryNext(host.progression.state)) return null; // (a story waiting elsewhere still has its card)
      const water = low ? look?.(host) : null;
      const make = !due ? null : due.kind === 'prologue' || due.kind === 'visit' ? build : later[/** @type {'dam'} */ (due.kind)];
      const live = due && make ? make(host, due, /** @type {never} */ (water)) : null;
      if (!live && !water) return {};
      tellSoFar(live?.soFar);
      const hush = live ? createHush(host.session, /** @type {{ log?: Parameters<typeof createHush>[1] }} */ (/** @type {unknown} */ (host.walk))?.log) : null;
      const deep = live ? createDeepHelp(host, { early: due?.kind === 'ceremony' }) : null;
      let gone = false;
      // the visit that earns the last clan's trust says at once where to go
      let toTell = due?.kind === 'prologue' || due?.kind === 'visit';
      const tellNext = () => {
        if (!toTell || !live?.over?.()) return;
        toTell = false;
        const next = longDryNext(host.progression.state);
        if (next) host.say(next.text);
      };
      const quiet = () => { if (live?.over?.()) hush?.restore(); else hush?.apply(); };
      // The apprentice ceremony (promotion.js): a kit's prologue ends with her rank raised (the host's part()); a cut sequence then shows it.
      // It waits for the lines already up, so the clan's own are not queued behind them. A second cat on this screen puts it away.
      const rank = () => (host.progression.state?.equipped ? storedRank(host.progression.state, walkedCatId(host.progression.state)) : 1);
      const earns = due?.kind === 'prologue' && rank() < 1 && !coop.two;
      const before = earns ? herNameNow(host.progression.state) : null;
      const loading = earns ? import('./promotion.js').catch(() => null) : null; // (a lazy piece of its own: fetched while she plays)
      let scene = /** @type {{ active(): boolean, update(dt: number): void, afterCamera(dt: number): void, dispose(): void } | null} */ (null);
      let sceneState = /** @type {'waiting' | 'starting' | 'shown'} */ ('waiting'), waited = 0;
      const ceremony = (/** @type {number} */ dt) => {
        if (!earns || sceneState === 'shown' || gone) return;
        if (scene?.active()) { scene.update(dt); return; }
        if (sceneState === 'starting' || !live?.over?.() || rank() < 1 || coop.two) return;
        waited += dt;
        if (waited < 1 || (linesUp() && waited < 12)) return;
        sceneState = 'starting';
        void loading?.then((mod) => {
          if (gone || coop.two || !mod) { sceneState = 'shown'; return; }
          scene = mod.createApprentice(host, { territory, before, onDone: () => { sceneState = 'shown'; } });
          if (!scene) sceneState = 'shown';
        });
      };
      // The walk builds its intruders and patrol just after it starts its story, in the same tick: hush them before the first frame.
      queueMicrotask(() => { if (!gone && !coop.two) quiet(); });
      // A part is "being played" until its closing lines have left the screen: no tip, goals chip or card pops up over them.
      const playing = () => (!!live && (live.busy ? live.busy() : !live.over?.())) || !!scene?.active() || sceneState === 'starting';
      let closing = 0; // seconds left for those lines
      const hear = (/** @type {number} */ dt) => {
        if (playing()) closing = CLOSING_MAX;
        else if (closing > 0) closing = linesUp() ? closing - dt : 0;
      };
      return {
        ...live,
        busy: () => playing() || closing > 0,
        update(dt, t, catPos) { water?.show(true); live?.update?.(dt, t, catPos); deep?.update(dt, catPos, !live?.over?.()); tellNext(); quiet(); ceremony(dt); hear(dt); },
        afterCamera(dt) { if (scene?.active()) scene.afterCamera(dt); },
        settled() { quiet(); live?.settled?.(); },
        paused() { scene?.dispose(); sceneState = 'shown'; hush?.restore(); water?.show(false); live?.paused?.(); deep?.update(0, { x: 0, z: 0 }, false); },
        dispose() { gone = true; scene?.dispose(); tellSoFar(null); hush?.restore(); water?.show(false); live?.dispose?.(); deep?.dispose(); },
      };
    },
  };
}
