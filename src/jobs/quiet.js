// The world sits out the props a job borrows ONLY while that job runs (areaLife.jobQuiet): from just before it is built until it is disposed (finished and its box gone, left, crashed
// or roomCheck). Part of the lazy jobs chunk; no imports.
/** @template {{ done: boolean, active: boolean, dispose: () => void } | null} J @param {{ jobQuiet?: (on: boolean) => void }} areaLife @param {() => J} start @param {(kind: string, err: unknown) => void} [note] @returns {J} */
export function runQuietly(areaLife, start, note) {
  const quiet = (/** @type {boolean} */ on) => { try { areaLife.jobQuiet?.(on); } catch (err) { note?.('job', err); } };
  quiet(true);
  const live = start();
  if (!live || (live.done && !live.active)) quiet(false); // no job, or one already finished before the walk was put down (a bare stand-in)
  else {
    const end = live.dispose.bind(live);
    live.dispose = () => { try { end(); } finally { quiet(false); } };
  }
  return live;
}
