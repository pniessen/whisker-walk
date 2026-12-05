// A stable sha256 of a plain value, for tests that pin a built plan's numbers to a recorded hash. Numbers are
// rounded to 5 decimals first: the Linux CI's sin and cos differ from a Mac's in the last bits.
import { createHash } from 'node:crypto';

export const stableSha = (v) => createHash('sha256')
  .update(JSON.stringify(v, (_k, x) => (typeof x === 'number' ? Math.round(x * 1e5) / 1e5 : x)))
  .digest('hex');
