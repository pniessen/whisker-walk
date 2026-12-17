// A pins table: rows of source-text checks run as ONE test (docs/test-diet.md, step 6). Every row runs, and the one failure
// message names each broken row. A row is [name, check]; the check reads source with readSource and uses expect.
import { it, expect } from 'vitest';

export function pinsTable(title, rows) {
  it(title, () => {
    const broken = [];
    for (const [name, check] of rows) {
      try {
        check();
      } catch (e) {
        broken.push(`${name}: ${String(e?.message ?? e).split('\n')[0].slice(0, 240)}`);
      }
    }
    expect(broken, `broken pins:\n${broken.join('\n')}`).toEqual([]);
  });
}
