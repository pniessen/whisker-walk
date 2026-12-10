// The one source of truth for "no children's ages or grades in the public repo" (CLAUDE.md).
// Used by test/noages.scan.test.js and by the pre-push hook (scripts/githooks/pre-push).
// Built from pieces so this file does not trip itself.
const n = ['9', '11'].join('|');
const yr = ['year', 'old'].join('-');
export const noAgesPattern = new RegExp(
  [`girl of 1${1}`, `boy of ${9}`, `\\b(${n})-${yr}s?\\b`, `aged (9 and 11|11 and 9)`, `\\b(3rd|5th|third|fifth)[- ]grade`, `1${1}th birthday`].join('|'),
  'i',
);
