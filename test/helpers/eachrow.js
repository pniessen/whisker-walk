// eachRow(rows, label, check): one test over many near-identical rows (docs/test-diet.md). Every row runs, even after one
// fails, and the single failure names each row that broke. `after` runs after every row, pass or fail: what an afterEach
// did between the separate tests (reset the room, give the clock back).

/**
 * @template T
 * @param {readonly T[]} rows
 * @param {(row: T, i: number) => string} label
 * @param {(row: T, i: number) => unknown} check
 * @param {{ after?: () => unknown }} [opts]
 */
export async function eachRow(rows, label, check, { after } = {}) {
  // Never empty: an empty table would be a silent pass.
  if (!rows.length) throw new Error('eachRow: no rows');
  const bad = [];
  for (let i = 0; i < rows.length; i++) {
    try {
      await check(rows[i], i);
    } catch (e) {
      bad.push(`[${label(rows[i], i)}] ${e instanceof Error ? e.message : String(e)}`);
    } finally {
      if (after) await after();
    }
  }
  if (bad.length) throw new Error(`${bad.length} of ${rows.length} rows failed:\n${bad.join('\n')}`);
}
