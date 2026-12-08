// What the jobs core shares with the job runner (live.js, a later chunk fetched with the place: places/registry.js loadPlace), as a leaf: a place chunk
// registers its endings and the job set asks HUSH without either of them bringing the runner along.
export const ENDINGS = /** @type {Record<string, Function>} */ ({});
export const registerEnding = (/** @type {string} */ id, /** @type {Function} */ fn) => { ENDINGS[id] = fn; };
// Yes, bystanders keep quiet within HUSH metres of anything a job's current step is about (live.js jobHush, notice.js).
export const HUSH = 10;
