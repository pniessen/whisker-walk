// "Say hello to 3 cats" says nothing of where the cats are. While that is the goal on show (the one-goal walks), the
// nearest cat not yet greeted wears the gold ground ring the first walk's stray wears, shows as the map's one dot,
// and, once, when no cat has been in the picture for a while, the view turns to her (the child's own dragging is
// never fought). Lazy: walkstart.js imports it only for a walk that shows one goal at a time. No words, no saved data.
import { totalWalks } from '../catrole.js';
import { flat } from './guidewalkkit.js';
import { groundRing } from './guidecues.js';
import { inPicture, turnToward } from '../placestory/longdry/viewturn.js';

export const CUE_TURN_AFTER_S = 8;   // no cat in the picture this long: the view turns once
export const ONE_GOAL_WALKS = 3;     // a player who has finished fewer walks than this sees the next goal alone
export const CUE_STILL_S = 1;        // ...and only when the child has not turned the view for this long
const FAR_M = 1e4;
const NEAREST = Object.freeze({ ungreetedOnly: true, excludeCross: true }); // asked every frame: one object, not a new one
const unfinished = (/** @type {{ id?: string, done?: boolean }} */ goal) => !goal.done;

/** @param {import('../types/session.js').WalkSession} s the walk session @param {{ camera?: import('../placestory/longdry/viewturn.js').Viewer['camera'], state: { walks: unknown }, player: { viewYaw?: () => number, setViewYaw?: (yaw: number) => void } }} kit @returns {ReturnType<typeof make> | null} */
export function createGreetCue(s, kit) {
  const one = !!s.goals && totalWalks(kit.state.walks) < ONE_GOAL_WALKS; // (this walk is not counted yet)
  globalThis.document?.getElementById('hud-goals')?.classList?.toggle('one', one); // the goals box draws the next goal alone (ui/hud.js setGoals)
  return one ? make(s, kit) : null;
}

/** @param {import('../types/session.js').WalkSession} s @param {{ camera?: import('../placestory/longdry/viewturn.js').Viewer['camera'], player: { viewYaw?: () => number, setViewYaw?: (yaw: number) => void } }} kit */
function make(s, kit) {
  const walk = { camera: kit.camera, player: kit.player };
  let ring = /** @type {import('three').Mesh | null} */ (null);
  let on = /** @type {{ group: import('three').Object3D } | null} */ (null);
  let out = 0, still = 0, turned = false, lastYaw = NaN;
  const drop = () => {
    if (!ring) return;
    ring.parent?.remove(ring); ring.geometry.dispose(); /** @type {import('three').Material} */ (ring.material).dispose(); ring = null; on = null;
  };
  // the goal on show is the first unfinished one, and it is this one
  const wanted = () => { return s.goals?.goals?.find(unfinished)?.id === 'greet-cats'; };
  const api = {
    /** the map's dot (a position) or null */ dot: /** @type {{ x: number, z: number } | null} */ (null),
    ring: () => ring, turned: () => turned,
    /** @param {number} dt */
    update(dt) {
      const near = wanted() ? /** @type {{ nearest?: (...a: unknown[]) => { group: import('three').Object3D } | null } | undefined} */ (s.strayCats)?.nearest?.(s.cat.position, FAR_M, NEAREST) ?? null : null;
      if (!near) { drop(); api.dot = null; out = 0; return; }
      if (near !== on) { drop(); ring = groundRing(); near.group.add(ring); on = near; }
      const p = near.group.position;
      api.dot = p;
      const yaw = kit.player.viewYaw?.() ?? 0;
      still = Number.isFinite(lastYaw) && Math.abs(yaw - lastYaw) < 1e-3 ? still + dt : 0;
      lastYaw = yaw;
      if (inPicture(walk, p) || flat(s.cat.position, p) < 3) { out = 0; return; }
      out += dt;
      if (!turned && out >= CUE_TURN_AFTER_S && still >= CUE_STILL_S) turned = turnToward(walk, s.cat.position, p);
    },
    dispose() { drop(); api.dot = null; },
  };
  return api;
}

