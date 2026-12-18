// Venice S5a: High water (the tide moment, board laying, boots keepsake).
// Pure state machine (no THREE.js, no saves, no clock), deterministic by day key.
import { mulberry32, seedFromCode } from '../../rng.js';

/** @typedef {{ boardsLaid: number, boardInHand: boolean, bootsWorn: boolean }} S5aState */

export const S5A_FLAG = Object.freeze({
  BOARDS_HUNG: 1 << 4, // flag bit 4: she has laid the boards
});

export const S5A_KEEP = Object.freeze({
  TIDEBOOTS: 1, // keeps bit 1: High-water Boots
});

// Determine if a day is a high-water evening (1 of 3 days).
// Deterministic by the date string; same for all cats on the same day.
/** @type {(dayStr: string) => boolean} */
export function isTideDay(dayStr) {
  const seed = seedFromCode(dayStr);
  const rng = mulberry32(seed);
  return rng() < (1 / 3);
}

// Read state from a saved record.
/** @param {{ step: number, flags: number, slot: number[] }} rec */
export function readS5aState(rec) {
  const slot = rec.slot || [];
  return {
    boardsLaid: slot[4] ?? 0,
    boardInHand: !!(slot[5] ?? 0),
    bootsWorn: !!(slot[6] ?? 0),
  };
}

// Flatten state to save slots.
/** @param {S5aState} st */
export function slotsOfS5a(st) {
  return [0, 0, 0, 0, st.boardsLaid, st.boardInHand ? 1 : 0, st.bootsWorn ? 1 : 0];
}

// Try to pick up a board (at the heap).
/** @param {S5aState} st */
export function pickupBoard(st) {
  if (st.boardInHand || st.boardsLaid >= 3) return null; // already have one or already laid all 3
  return { ...st, boardInHand: true };
}

// Try to lay a board (needs to have one in hand, in order).
/** @param {S5aState} st */
export function layBoard(st) {
  if (!st.boardInHand) return null; // need a board in hand
  if (st.boardsLaid >= 3) return null; // already all 3 laid
  return { ...st, boardsLaid: st.boardsLaid + 1, boardInHand: false };
}

// Try to take the boots (after all 3 boards are laid).
/** @param {S5aState} st */
export function takeBoots(st) {
  if (st.boardsLaid < 3 || st.bootsWorn) return null; // need 3 boards, and not already taken
  return { ...st, bootsWorn: true };
}
