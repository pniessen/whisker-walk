// The shorthand a place's job rows are written in (src/jobs/places/<id>jobs.js): the job set's one-line row makers, in a file of their own so the shared core stays small.
// Pure: no THREE, no DOM, no clock, no random number.
/** @typedef {import('./jobset.js').JobSource} JobSource */

// place, id, short name (the nameKey is job.name.<place>.<short>), stats: a Big Job recipe (src/jobs/places/<place>.js)
export const R = (/** @type {string} */ place, /** @type {string} */ id, /** @type {string} */ short, /** @type {string[]} */ stats) => ({ id, place, source: /** @type {JobSource} */ ('recipe'), stats, nameKey: `job.name.${place}.${short}` });
// source, place, short name, stats: a hand-built job (id is <place>-<short>)
export const H = (/** @type {JobSource} */ source, /** @type {string} */ place, /** @type {string} */ short, /** @type {string[]} */ stats) => ({ id: `${place}-${short}`, place, source, stats, nameKey: `job.name.${place}.${short}` });
// an errand-of-the-day kind of a story place
export const E = (/** @type {string} */ place, /** @type {string} */ short, /** @type {string[]} */ stats) => H('errand-of-day', place, short, stats);
