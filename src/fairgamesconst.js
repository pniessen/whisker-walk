// =============================================================================
// The Fairground games' numbers and small helpers (split out of fairgames.js
// so the finds can share them): GAME, the distance and clamp helpers, the water test.
// Plain numbers. No THREE, no DOM.
// =============================================================================

export const GAME = Object.freeze({
  OFFER_R: 2.4,        // a game is offered this near its spot
  LEAVE_R: 8,          // a won game is on offer afresh once she is this far away (and the tins are back on their shelf)
  // tin-can alley
  TINS: 6,
  BAT_MAX: 3,          // one bat brings down one to three tins
  // hook-a-duck
  DUCK_PICK_R: 0.8,
  DUCK_STARS: 2,       // of the seven, reshuffled every go
  DUCK_PLAIN_MAX: 3,   // after this many plain ducks the next one has a star
  DUCK_TURN: 0.16,     // radians a second: how fast the ducks drift round the pool
  POOL_OUT: 0.25,      // carried this far past the pool's edge, a duck is turned over
  // ring the bell
  PAD_R: 1.0,          // a pounce that brings her this near the pad's middle has hit it
  RUN_SPEED: 1.4,      // metres a second: moving at least this fast is a run-up (any cat's walk is)
  RUN_FULL: 6,         // metres of run-up that send the marker all the way
  RUN_FADE: 5,         // metres of run-up lost for each second she dawdles
  RING: 0.9,           // the marker rings the bell from this high (so 5.4 m of run-up)
  SHORT: 0.86,         // a marker that does not ring is never shown higher than this
  FLOOR: 0.18,         // nor lower than this: every pounce moves it
  BELL_TRIES: 3,       // the third pounce of a go always rings
  // the finds
  FORTUNE_R: 1.15,
  MUSIC_R: 2.0,
  FLOSS_R: 1.25,
  WISP_TIME: 60,       // seconds the wisp of candyfloss stays on her whiskers (a look, not a game's clock)
  WATCH_R: 1.6,
  JUGGLER_FAR: 9,      // the juggler has picked his ball up again once she is this far away
  BALL_R: 0.09,
  BALL_BAT: 0.5,
  BALL_ROLL: 2.8,
  BALLOON_SHY: 3.2,    // the balloon drifts away from a cat this near
  BALLOON_FLEE: 1.5,   // metres a second: slower than any cat walks
  BALLOON_DRIFT: 0.45,
  BALLOON_CATCH: 1.3,  // a pounce this near catches it
  BALLOON_INSET: 1.2,  // it stays this far inside its field
});

export const dist = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
export const clamp = (v, lo, hi) => Math.min(hi, Math.max(lo, v));
export const TAU = Math.PI * 2;

export function inWater(waters, x, z, margin = 0) {
  for (const w of waters ?? []) {
    if (w.kind === 'circle' && Math.hypot(x - w.x, z - w.z) < w.r + margin) return true;
  }
  return false;
}
