// The juggler's costume: one person across the Fairground (the show's own juggler, src/fairshow.js, and the job's, src/jobs/places/fairacts.js).
// Opt-in only: src/people/look.js never deals a harlequin top or a jester hat to a visitor.
const VIOLET = 0x7a1fd0, YELLOW = 0xffd10a;
export const JUGGLER_COSTUME = Object.freeze({
  top: Object.freeze({ kind: 'harlequin', color: VIOLET, color2: YELLOW }),
  bottom: Object.freeze({ kind: 'trousers', color: YELLOW, color2: VIOLET }), // (the legs swap colours with the chest)
  hat: Object.freeze({ kind: 'jester', color: VIOLET, color2: YELLOW }),
});
