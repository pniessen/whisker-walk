// The bigger shop (2026-12-22), start-up side: the switch, the rows as one compact table, and the slot the lazy kit plugs into.
// Forty things to wear in eight collections of five, and twenty den things in four. Names, models and the den toys live in
// the lazy kit (src/cat/shopkit.js, src/world/denshopart.js); a row's name is read from the kit when it is shown.
// THE IDS ARE APPEND-ONLY: every one may be somebody's bought piece. An id is the collection plus an ending, 3 to 16 letters.
// Switch: ON for everyone (owner, 2026-12-23, with save format 24); ?newshop=0 turns it off; with nothing in the address (the iOS app, node tests) NEWSHOP_DEFAULT_ON.
// Off: nothing here is sold, but a piece she owns stays hers and is drawn (the switch hides, it never deletes).
// UNDO: set NEWSHOP_DEFAULT_ON to false (the old default, ON only with ?newshop=1). An older build drops ids it does not know (docs/save-format.md).
export const NEWSHOP_DEFAULT_ON = true;
/** @type {boolean | null} */ let forced = null;
export function setNewshopForced(/** @type {boolean | null | undefined} */ v) { forced = v === null || v === undefined ? null : !!v; }
export function newshopOn() {
  if (forced !== null) return forced;
  try {
    const q = new URLSearchParams(globalThis.location?.search ?? '').get('newshop');
    return q === '0' ? false : q === '1' ? true : NEWSHOP_DEFAULT_ON;
  } catch {
    return NEWSHOP_DEFAULT_ON;
  }
}
// The price ladder: four steps, then the collection's grand piece. Slot letters: c collar, n neck, h head, f face, b body,
// k back, t feet. Each collection: its name, the grand price, then five endings (cheapest first), a wear ending with its slot letter.
const WEAR = 'harbour 1200 ropec scarfn caph bootst coatb|peak 1500 cordc snoodn gogglesf bobbleh packk|comet 1400 starc specsf bootst capeb planetk|garden 1300 daisyc leafn clogst bonneth petalb|baker 1200 bowc kerchiefn bunst apronb chefh|castle 2000 crestc cowln bootst cloakb helmh|tune 1800 notec specsf bown phonesh guitark|candy 1100 lollyc heartsf jellyt coatb cupcakeh';
const DEN = 'harbour 1200 crate bottle lamp wheel seat|comet 1400 rug mobile globe rocket dome|tune 1500 drum stand box piano record|play 1600 blocks top horse tent train';
/** @typedef {{ readonly name: string, readonly price: number, readonly shop: string, readonly slot?: string }} ShopRow */
const rows = (/** @type {string} */ table, /** @type {number} */ cut) => /** @type {Readonly<Record<string, ShopRow>>} */ (Object.freeze(Object.fromEntries(table.split('|').flatMap((set) => {
  const [shop, grand, ...ends] = set.split(' ');
  return ends.map((e, i) => {
    const id = shop + e.slice(0, e.length - cut);
    return [id, Object.freeze({ get name() { return kit?.NAMES[id] ?? id; }, price: [60, 120, 250, 500, +grand][i], shop, slot: cut ? 'collar neck head face body back feet'.split(' ')['cnhfbkt'.indexOf(e.slice(-1))] : undefined })];
  });
}))));
export const SHOP_WEAR = rows(WEAR, 1);
export const SHOP_DEN = rows(DEN, 0);

// The lazy kit registers itself here; a shop id with no kit loaded draws nothing. When it lands every onShopKit listener
// is called, so a cat drawn before it is drawn again (each cat stage listens, src/ui/catstage.js).
/** @typedef {typeof import('./cat/shopkit.js').SHOP_TABLES} ShopKit */
let kit = /** @type {ShopKit | null} */ (null);
const heard = /** @type {Set<() => void>} */ (new Set());
export const onShopKit = (/** @type {() => void} */ fn) => { heard.add(fn); return () => { heard.delete(fn); }; };
export const registerShopKit = (/** @type {ShopKit} */ k) => { kit = k; for (const fn of [...heard]) { try { fn(); } catch { /* one stage's failure is its own */ } } };
export const shopKit = () => kit;
// The builder for a shop id in one of the kit's tables, or null (no kit yet, or not a shop id).
/** @template {Exclude<keyof ShopKit, 'NAMES'>} T @param {T} table @param {unknown} id @returns {ShopKit[T][keyof ShopKit[T]] | null} */
export function shopEntry(table, id) { const t = kit?.[table]; return t && typeof id === 'string' && Object.hasOwn(t, id) ? t[/** @type {keyof ShopKit[T]} */ (id)] : null; }
// Fetch the kit once (at start-up when the shop is on or she owns a piece of it; the shop screen before it opens).
let loading = /** @type {Promise<unknown> | null} */ (null);
export const loadShopKit = () => (loading ??= import('./cat/shopkit.js').then((m) => kit || m.installShopKit(), () => { loading = null; }));
// At start-up (src/bootprefetch.js): fetch the kit when the shop is on, or when she (or the den) owns a piece of it.
export function shopPrefetch(/** @type {{ unlocked?: { accessories?: unknown[] }, den?: { owned?: unknown[] } } | null | undefined} */ state) {
  const owns = [...(state?.unlocked?.accessories ?? []), ...(state?.den?.owned ?? [])].some((id) => typeof id === 'string' && (Object.hasOwn(SHOP_WEAR, id) || Object.hasOwn(SHOP_DEN, id)));
  if (newshopOn() || owns) loadShopKit();
}
