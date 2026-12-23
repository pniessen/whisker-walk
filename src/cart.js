// The Travelling Cart (docs/superpowers/specs/2026-12-07-paw-sink-design.md, A): four pieces a week from a fixed, published cycle
// of 32 in 8 weeks, two to wear and two small den pieces. Start-up side, tiny: the rows and the calendar, no art.
// THE CYCLE IS NOT RANDOM: the week is counted from the device's local calendar date (Monday to Sunday; week 0 of the cycle
// began on Monday 5 Jan 1970), so every device shows the same four pieces in the same week, and nothing is read from a server.
// After week 8 it starts again: nothing is ever gone for good, and nothing counts down. An owned piece is hers always.
// The looks live in src/cat/cartwear.js (hats, scarves), src/cat/foundneck.js (collars) and src/world/dencart.js (den).
//
// Switch: ?cart=1 turns the cart on in a browser, ?cart=0 off; with nothing in the address (the iOS app, node tests) CART_DEFAULT_ON.
// ?cartweek=1..8 pins the week (pictures and tests). Read at call time. A test forces both with setCartForced / setCartWeekForced.
export const CART_DEFAULT_ON = true; // on for everyone since 2026-12-22 (UNDO: false)
export const CART_WEEKS = 8;
const DAY_MS = 86400000;

/** @typedef {{ id: string, kind: 'wear' | 'den', slot?: string, emoji: string, name: string, price: number, week: number }} CartPiece */

/** @type {(week: number, kind: 'wear' | 'den', id: string, emoji: string, name: string, price: number, slot?: string) => CartPiece} */
const row = (week, kind, id, emoji, name, price, slot) => Object.freeze({ id, kind, emoji, name, price, week, ...(slot ? { slot } : {}) });
const wear = (/** @type {number} */ w, /** @type {string} */ slot, /** @type {string} */ id, /** @type {string} */ emoji, /** @type {string} */ name, /** @type {number} */ price) => row(w, 'wear', id, emoji, name, price, slot);
const den = (/** @type {number} */ w, /** @type {string} */ id, /** @type {string} */ emoji, /** @type {string} */ name, /** @type {number} */ price) => row(w, 'den', id, emoji, name, price);

// 8 weeks x 4. An id never changes once shipped. Wear: 6 hats, 6 scarves, 4 collars; den: 16 small pieces (none over half a metre tall).
export const CART_PIECES = Object.freeze([
  // week 1
  wear(0, 'head', 'mossbeanie', '🧶', 'Moss Beanie', 70), wear(0, 'neck', 'meadowscarf', '🌿', 'Meadow Scarf', 65),
  den(0, 'mossbed', '🌱', 'Moss Bed', 90), den(0, 'pondbowl', '🪷', 'Little Pond', 70),
  // week 2
  wear(1, 'collar', 'featherwrap', '🪶', 'Feather Charm', 120), wear(1, 'head', 'ferrycap', '⚓', 'Ferry Cap', 90),
  den(1, 'featherrug', '🪶', 'Feather Rug', 80), den(1, 'catnippot', '🌿', 'Catnip Pot', 60),
  // week 3
  wear(2, 'head', 'sunhat', '🌻', 'Sunshine Hat', 110), wear(2, 'neck', 'sunsetscarf', '🌇', 'Sunset Scarf', 75),
  den(2, 'paperlantern', '🏮', 'Floor Lantern', 100), den(2, 'boxfort', '📦', 'Box Fort', 70),
  // week 4
  wear(3, 'collar', 'mosspendant', '🍃', 'Moss Pendant', 90), wear(3, 'head', 'plumbeanie', '🫐', 'Plum Beanie', 70),
  den(3, 'boatbed', '⛵', 'Boat Bed', 140), den(3, 'yarnheap', '🧶', 'Yarn Heap', 60),
  // week 5
  wear(4, 'neck', 'berryscarf', '🍇', 'Berry Scarf', 65), wear(4, 'head', 'postcap', '📮', 'Postie Cap', 90),
  den(4, 'sunstool', '☀️', 'Sun Stool', 90), den(4, 'pawmat', '🐾', 'Paw-print Mat', 60),
  // week 6
  wear(5, 'collar', 'nightstar', '⭐', 'Night Star Collar', 150), wear(5, 'neck', 'oceanscarf', '🌊', 'Ocean Scarf', 75),
  den(5, 'shellbox', '🐚', 'Shell Box', 80), den(5, 'starpillow', '🌟', 'Star Pillow', 70),
  // week 7
  wear(6, 'head', 'explorerhat', '🧭', 'Explorer Hat', 120), wear(6, 'neck', 'rainscarf', '🌧️', 'Rainy Day Scarf', 70),
  den(6, 'acornbasket', '🌰', 'Acorn Basket', 90), den(6, 'hollowlog', '🪵', 'Hollow Log', 120),
  // week 8
  wear(7, 'collar', 'bellflower', '🔔', 'Bellflower Collar', 100), wear(7, 'neck', 'honeyscarf', '🍯', 'Honey Scarf', 65),
  den(7, 'mushroomseat', '🍄', 'Mushroom Seat', 110), den(7, 'hammockbed', '🛏️', 'Low Hammock', 150),
]);
export const CART_WEAR = Object.freeze(CART_PIECES.filter((p) => p.kind === 'wear'));
export const CART_DEN = Object.freeze(CART_PIECES.filter((p) => p.kind === 'den'));
/** @type {Readonly<Record<string, CartPiece>>} */
export const CART_BY_ID = Object.freeze(Object.fromEntries(CART_PIECES.map((p) => [p.id, p])));

// The CATALOG.accessories rows (`cart` is the week it is on the cart, 0 to 7) and the DEN_ITEMS rows.
export const CART_ACCESSORIES = Object.freeze(Object.fromEntries(CART_WEAR.map((p) => [p.id, { name: p.name, slot: p.slot, price: p.price, emoji: p.emoji, cart: p.week }])));
export const CART_DEN_ITEMS = Object.freeze(Object.fromEntries(CART_DEN.map((p) => [p.id, { name: p.name, price: p.price, cart: p.week }])));
export const CART_DEN_ICONS = Object.freeze(Object.fromEntries(CART_DEN.map((p) => [p.id, p.emoji])));

/** @type {boolean | null} */ let forced = null;
/** @type {number | null} */ let forcedWeek = null;
export function setCartForced(/** @type {boolean | null | undefined} */ v) { forced = v === null || v === undefined ? null : !!v; }
export function setCartWeekForced(/** @type {number | null | undefined} */ v) { forcedWeek = v === null || v === undefined ? null : v; }
export function cartOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('cart');
    return q === '0' ? false : q === '1' ? true : CART_DEFAULT_ON;
  } catch { return CART_DEFAULT_ON; }
}

/** The week of the cycle (0 to 7) on this device's calendar date. @param {Date | number} [now] */
export function cartWeek(now = new Date()) {
  let pin = forcedWeek;
  if (pin === null) { try { pin = Number(new URLSearchParams(globalThis.location?.search ?? '').get('cartweek')) || null; } catch { pin = null; } }
  if (pin !== null && Number.isInteger(pin) && pin >= 1 && pin <= CART_WEEKS) return pin - 1;
  const d = new Date(now);
  if (Number.isNaN(d.getTime())) return 0;
  // the local calendar date as a day count (Date.UTC, so a clock change never shifts it); day 4 is Monday 5 Jan 1970
  const days = Math.floor(Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()) / DAY_MS);
  return ((Math.floor((days - 4) / 7) % CART_WEEKS) + CART_WEEKS) % CART_WEEKS;
}

/** The four pieces of a week (0 to 7), wear first as listed. @param {number} week */
export const cartPieces = (week) => CART_PIECES.filter((p) => p.week === week);
/** Is a piece with this `cart` week on sale now? A piece with no cart week is always sold by its own shop. @param {unknown} week @param {Date | number} [now] */
export const cartOpen = (week, now = new Date()) => week === undefined || week === null || (cartOn() && week === cartWeek(now));
