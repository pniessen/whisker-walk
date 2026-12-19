// ELDER CAT MOTION: settling down and getting up slowly (look only, 2026-12-17). The camp's two elders
// sit down, lie down and get up more slowly than warriors, with one pause part way down.
// A cat without userData.elder, or with it false, is identical to today.

export const OLD = Object.freeze({
  sitDown: 1.4,       // s: sit down (0.6 today)
  sitUp: 1.0,         // s: get up from a sit (0.45 today)
  napInn: 2.2,        // s: into the nap (0.9 today)
  napOut: 1.2,        // s: out of the nap; only before a sit (0.5 today)
  pauseShare: 0.22,   // of the move: how long the pause holds
  pauseAt: 0.45,      // of the way down: where the pause comes
  bendForeLeg: 0.3,   // share of strideLift swing bend: front leg (0.3 vs 1.0 today)
  bendHindLeg: 0.2,   // share of strideLift swing bend: hind leg (0.2 vs 1.0 today)
  walkBob: 0,         // m: walking bob (0 vs 0.008 today)
  headTipX: 0.13,     // rad: head tipped nose-down, in place
  tailLowerX: 0.35,   // rad: tail root lowered
});
