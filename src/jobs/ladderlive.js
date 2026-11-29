// =============================================================================
// PLACE JOBS: THE HELP LADDER, LIVE (task 18). Lazy jobs chunk only.
// The clock (ladder.js) says which rung; this applies it, in pictures and sound only:
//   rung 1  the cat perks her ears and looks at the clue (repeating every 6 s), the beacon's
//           sparkle holds a bright pulse and its sound plays louder;
//   rung 2  (player not moving) she trots 3.5 m toward the target by herself, then sits facing the
//           camera: session.autoTrot, walked by game/avatar.js, which stops it on any input;
//   rung 3  (only when the player asks) a scent trail in the job colour toward the target.
// It shows no words at all. The scent wobble uses its own
// seeded stream, never the walk's.
// =============================================================================
import { JOB_SPARKLE_COLOR } from './sparkle.js';
import { mulberry32 } from './tools.js';

export const PERK_SECONDS = 1.5; // one perk's length
export const PERK_EVERY = 6; // seconds between perks while rung 1 holds
export const LOUD = 1.6; // the cue's loudness at rung 1
export const TROT_METRES = 3.5;

// Where the ladder points for a step: a carry step (or a reach with `holding`) aims at the item, step.itemAt, until it is in her mouth, and at
// step.where after. heldId = the id of what she holds now (or null).
export function ladderAim(step, heldId) {
  const id = step?.kind === 'carry' ? step.item : step?.kind === 'reach' ? step.holding : null;
  if (id && step.itemAt && heldId !== id) return step.itemAt;
  return step?.where ?? null;
}

// apply(rung, step, beacon, ask) is idempotent: the same rung, step and beacon again does nothing
// (no re-perk, no new trot). Rung 3 lays a trail only when `ask` (a counter the caller raises on
// each ask, e.g. 1, 2, 3) is higher than the last one seen.
//
// ctx: { session, sparkle, cues, scent, seed, clock, player? }
//   clock(): REQUIRED, the walk clock avatar.js reads for notice.until (clock.elapsedTime); throws if missing
//   player: read for inputActive, so rung 2 never starts under the player's hand
export function createLadderLive({ session, sparkle, cues, scent, seed = 1, clock, player = null }) {
  if (typeof clock !== 'function') throw new Error('createLadderLive needs clock: () => walk clock seconds (clock.elapsedTime)');
  const rand = mulberry32((seed >>> 0) || 1);
  const now = () => clock();
  let lastAsk = 0;
  let rung = 0;
  let step = null;
  let beacon = null;
  let sincePerk = 0;

  function perk() {
    const at = step?.notice;
    if (!at) return;
    session.notice = { at: { x: at.x, y: at.y, z: at.z }, until: now() + PERK_SECONDS, kind: 'perk' };
    sincePerk = 0;
  }

  function undoRung12() {
    if (beacon?.sparkleId != null) sparkle?.pulse(beacon.sparkleId, 0);
    beacon?.cueHandle?.setLoud?.(1);
    if (session.autoTrot) session.autoTrot = null;
  }

  return {
    apply(r, nextStep, nextBeacon, ask = 0) {
      if (r === 3) { // the player asked: a trail, once per new ask
        if (!(ask > lastAsk)) return;
        lastAsk = ask;
        const to = ladderAim(nextStep, session.carry?.mouth?.held?.id ?? null);
        const from = session.cat?.position;
        if (to && from) scent?.trailTo({ x: from.x, z: from.z }, { x: to.x, z: to.z }, { color: JOB_SPARKLE_COLOR, rand });
        return;
      }
      if (r === rung && nextStep === step && nextBeacon === beacon) return;
      if (nextStep !== step || nextBeacon !== beacon || r < rung) undoRung12();
      step = nextStep ?? null;
      beacon = nextBeacon ?? null;
      rung = r;
      if (r >= 1) {
        if (beacon?.sparkleId != null) sparkle?.pulse(beacon.sparkleId, 1);
        beacon?.cueHandle?.setLoud?.(LOUD);
        if (r === 1) perk();
      }
      const aim = r === 2 ? ladderAim(step, session.carry?.mouth?.held?.id ?? null) : null;
      if (aim && !player?.inputActive) {
        session.autoTrot = { to: { x: aim.x, z: aim.z }, left: TROT_METRES };
      }
    },
    clear() {
      undoRung12();
      rung = 0;
      step = null;
      beacon = null;
      sincePerk = 0;
    },
    update(dt) {
      if (rung !== 1) return;
      sincePerk += dt;
      if (sincePerk >= PERK_EVERY) perk();
    },
  };
}
