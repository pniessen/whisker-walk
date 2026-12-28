// The names of the parts of a split coverage run (scripts/testdiet.mjs). A part that went missing would only show as
// a small coverage fall, maybe inside the allowed one, so the merge refuses anything but exactly 1..N.

/** @param {string} shard "I/N" */
export function blobName(shard) {
  const m = /^([1-9]\d*)\/([1-9]\d*)$/.exec(shard);
  if (!m || Number(m[1]) > Number(m[2])) throw new Error(`testdiet: --shard wants I/N, got "${shard}"`);
  return `blob-${m[1]}-${m[2]}.json`;
}

/** @param {string[]} names files found. @returns {string} what is wrong, or '' when every part is there. */
export function partsProblem(names) {
  const total = Number(/^blob-\d+-(\d+)\.json$/.exec(names[0] ?? '')?.[1]);
  if (!total) return `no coverage parts found (${names.join(', ') || 'empty folder'})`;
  const want = Array.from({ length: total }, (_, i) => blobName(`${i + 1}/${total}`));
  if (want.slice().sort().join() === names.slice().sort().join()) return '';
  return `expected ${total} coverage parts, found: ${names.join(', ')}`;
}
