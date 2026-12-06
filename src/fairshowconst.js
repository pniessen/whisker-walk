// The Fairground show's timings (split out of src/fairshow.js, which re-exports SHOW).
export const SHOW = Object.freeze({
  TIN_FALL: 0.5,       // seconds a batted tin takes to tumble to rest
  TIN_BACK: 0.45,      // and to hop back onto the shelf
  MARKER_UP: 0.55,     // seconds the bell's marker takes to shoot up
  MARKER_HOLD: 1.3,    // and stays there
  MARKER_DOWN: 0.9,    // and slides back down
  BALLOON_Y: 1.25,     // how high the runaway balloon floats (its string hangs to a cat's reach)
  PFF: 0.7,            // seconds a caught balloon takes to go down
  JUGGLE: 2.3,         // radians a second round the juggler's pattern
});
