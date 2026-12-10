// THE CHIMNEY NOOK on the Rooftops (docs/superpowers/specs/2026-12-07-movement-skill-trials-design.md section 2.1, the Tightrope Tail key):
// a small flat roof in the terrace's slates at the east end, with a washing line to it from the roof terrace that only a cat with
// Tightrope Tail will step onto (the crossing's `requires`, src/traversal.js). A kitten's lost toy is pegged there, with a golden mouse
// and a view. Plain data with no imports, so roofsplan.js can take it without a cycle; the drawing is src/world/roofsnook.js.
// test/trials.contract.test.js holds the numbers to the plan: the line's ends are on the roof terrace (x 14.3..20) and on the nook.

const FLAT = 6.6; // roofsplan.js LEVELS.FLAT
const P = (x, z, y) => ({ x, z, y });

export const NOOK_BLOCK = Object.freeze({ id: 'nook', kind: 'flat', x0: 25.4, x1: 28.6, z0: 9.4, z1: 12, y: FLAT });

// line-3: roof terrace -> nook, sagging 0.3 over 6.2 m (under the 12 m a crossing may run), 0.4 m inside each roof's edge like line-1 and line-2.
const A = 19.6;
const B = 25.8;
const Z = 11.62; // 0.55 m from the sleeping cat's sill (12.17) and 0.12 m clear of the slates at the line's sag
export const NOOK_LINE = Object.freeze({
  id: 'line-3', kind: 'line', requires: 'tightrope-tail',
  points: Object.freeze([P(A, Z, FLAT), P(A + 0.5, Z, FLAT), P((A + B) / 2, Z, FLAT - 0.3), P(B - 0.5, Z, FLAT), P(B, Z, FLAT)]),
});

// The three rewards, all on the nook: a find (no `y`: the walk adds the ground under it), a golden mouse (goldmice.js holds the same), a view.
export const NOOK_FIND = Object.freeze({ id: 'roofs-6', x: 26.3, z: 10.1, label: 'a kitten’s lost toy mouse' });
export const NOOK_SCENIC = Object.freeze({ id: 'chimney-nook', x: 27.2, z: 10.8, label: 'the chimney nook' });
export const NOOK_GOLD = Object.freeze({ id: 'gm-roofs-4', x: 28, z: 11.2, y: 0 });
