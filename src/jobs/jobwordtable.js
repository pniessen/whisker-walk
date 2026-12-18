// The job words' one table (jobwords.js's shared lines, and each place's own lines as its jobs file is imported), in a file of its own so the map card can
// hold it without the shared words. A lazy file. Pure: no THREE, no DOM.
/** @type {Record<string, string | (() => string)>} */
export const LINES = {};

/** @type {((words: Record<string, string | (() => string)>) => void) | null} */ let sink = null;
/** Where words added from now on go as well (the jobs core hands in the phrase table's addPhrases). Words already in the table are the caller's to pass on. */
export const setWordSink = (/** @type {typeof sink} */ fn) => { sink = fn; };

/** Add words to the table (and to the sink, if one is set). */
export function addJobWords(/** @type {Record<string, string | (() => string)>} */ words) {
  Object.assign(LINES, words);
  sink?.(words);
}
