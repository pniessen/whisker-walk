// The bigger shop's colours, start-up side (2026-12-22; docs/superpowers/specs/2026-12-22-shop-colours-design.md): the switch,
// the small per-player store of which colour and pattern each piece is worn in, and the hook buildCat calls. The recolour
// itself is in the lazy shop kit (src/cat/shoptint.js); a cat drawn before the kit lands is drawn again when it does.
// NOT IN THE SAVE: the store is one device key (whisker-walk-shop-tints), the cat's own (src/savekeys.js RESET_KEYS, so each
// player on a device has their own and a fresh cat clears it). Another device shows the pieces as they came.
// Switch: ON for everyone (owner, 2026-12-23); ?tints=0 turns it off; with nothing in the address TINTS_DEFAULT_ON. Off: every piece is drawn as it
// came and the colour screen is not offered; what was chosen stays in the store for when it is on.
import { SHOP_WEAR, shopKit } from './shophook.js';
import { safeStorage } from './safestorage.js';

// UNDO: set TINTS_DEFAULT_ON to false (the old default, ON only with ?tints=1).
export const TINTS_DEFAULT_ON = true;
export const TINTS_KEY = 'whisker-walk-shop-tints';
export const TINT_COUNT = 8; // colours 1..8 (0: as it came); the hexes are the kit's (src/cat/shoptint.js TINT_COLOURS)
export const PATTERN_SLOTS = Object.freeze(['body', 'neck']); // a pattern on a coat, cape or scarf; a hat or boots is one colour
/** @type {boolean | null} */ let forced = null;
export function setTintsForced(/** @type {boolean | null | undefined} */ v) { forced = v === null || v === undefined ? null : !!v; }
export function tintsOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('tints');
    return q === '0' ? false : q === '1' ? true : TINTS_DEFAULT_ON;
  } catch {
    return TINTS_DEFAULT_ON;
  }
}
/** May this piece take a pattern (a coat, cape or scarf of the shop)? */
export const takesPattern = (/** @type {unknown} */ id) => typeof id === 'string' && Object.hasOwn(SHOP_WEAR, id) && PATTERN_SLOTS.includes(SHOP_WEAR[id].slot ?? '');

/** @typedef {Readonly<Record<string, readonly [number, number]>>} Tints */
// Untrusted in, clean out: only shop pieces, a whole colour 1..8 and a pattern 0..2 (0 for a piece that takes none).
export function sanitizeTints(/** @type {unknown} */ raw) {
  /** @type {Record<string, readonly [number, number]>} */ const out = {};
  const t = raw && typeof raw === 'object' ? /** @type {{ t?: unknown }} */ (raw).t : null;
  if (!t || typeof t !== 'object' || Array.isArray(t)) return out;
  for (const [id, v] of Object.entries(t)) {
    if (!Object.hasOwn(SHOP_WEAR, id) || !Array.isArray(v)) continue;
    const [c, p] = v;
    if (!Number.isInteger(c) || c < 1 || c > TINT_COUNT) continue;
    out[id] = Object.freeze([c, takesPattern(id) && Number.isInteger(p) && p >= 0 && p <= 2 ? p : 0]);
  }
  return out;
}
let store = /** @type {Storage | null} */ (null);
/** @type {Tints | null} */ let cache = null;
/** For tests: read and write this store instead of the page's (null: the page's again). */
export function useTintStore(/** @type {Storage | null} */ s) { store = s; cache = null; }
const storage = () => (store ??= safeStorage());
export function readTints() {
  if (cache) return cache;
  try { cache = Object.freeze(sanitizeTints(JSON.parse(storage().getItem(TINTS_KEY) ?? 'null'))); } catch { cache = Object.freeze({}); }
  return cache;
}
/** The colour and pattern a piece is worn in: [0, 0] as it came. */
export const tintOf = (/** @type {unknown} */ id) => (typeof id === 'string' && readTints()[id]) || /** @type {const} */ ([0, 0]);
/** Choose a colour (0 puts it back as it came) and pattern for one piece; returns the new store. */
export function setTint(/** @type {string} */ id, /** @type {number} */ colour, pattern = 0) {
  /** @type {Record<string, readonly [number, number]>} */ const next = { ...readTints() };
  if (colour) next[id] = [colour, pattern]; else delete next[id];
  const clean = sanitizeTints({ t: next });
  try { storage().setItem(TINTS_KEY, JSON.stringify({ v: 1, t: clean })); } catch { /* a full or locked store: the choice lasts this visit */ }
  cache = Object.freeze(clean);
  return cache;
}
/** buildCat's last step: recolour the shop pieces this cat wears, when the switch is on and the kit is in. Returns the same cat. @template {import('three').Object3D} T @param {T} cat @returns {T} */
export function tintWorn(cat, /** @type {Readonly<Record<string, string | null | undefined>> | null | undefined} */ accessories) {
  const kit = shopKit();
  if (!kit || !accessories || !tintsOn()) return cat;
  const list = /** @type {[string, number, number][]} */ ([]);
  for (const id of Object.values(accessories)) { const [c, p] = tintOf(id); if (c && id) list.push([id, c, p]); }
  if (list.length) kit.TINT(cat, list);
  return cat;
}
