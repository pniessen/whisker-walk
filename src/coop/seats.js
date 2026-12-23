// Cat two on an area's own rides (split-screen couch play, docs/split-screen-s5-audit.md). The places' own prompts, rides and missions read cat one (session.perched, the one
// player), and their stage-A chunks are pinned to the byte, so cat two's way onto them lives HERE, in the couch walk's lazy files, and reaches a place only through what its life
// already shows (its rover, its seals, its claim events). One file per place, fetched only for that place; a place with no row has no seat for cat two (it is "forCats: one").
//
// loadSeat(areaId, host) -> Promise<{ promptAt(pos), interact(), carry(dt, body, player), release(body, player) } | null>
//   host = { life, session: () => the walk's session, log, progression, say(text) }
// A seat file exports createSeat(host) -> { sources: [prompt sources for cat two, forCats: 'two'], carry, release }; the prompts go through the per-cat arbiter
// (src/world/promptarbitercat.js) on cat two's slot, so a seat is one source in a list and a later offer is added to it, never fought over.
const moon = () => import('./seatmoon.js'), reef = () => import('./seatreef.js'), pillion = () => import('./seatpillion.js'), lend = () => import('./seatlend.js'), skate = () => import('./seatskate.js'), glide = () => import('./seatglide.js');
// a row is a list of seat files for the place (their sources join one arbiter; the first one that carries cat two holds it)
export const SEATS = { moon: [moon, pillion], reef: [reef], crystal: [pillion, lend], snowville: [pillion, lend], greenhouse: [lend], lighthouse: [lend], jungle: [lend], treehouse: [lend], venice: [pillion], skyreach: [glide] };

export async function loadSeat(/** @type {string} */ areaId, /** @type {import('../types/coop.js').SeatHost} */ host) {
  const own = /** @type {Record<string, (() => Promise<{ createSeat: (host: import('../types/coop.js').SeatHost) => import('../types/coop.js').Seat }>)[]>} */ (SEATS)[areaId];
  const row = host.life && 'skate' in host.life ? [...(own ?? []), skate] : own; // a place with found boards (skateboard) has them for cat two too
  if (!row) return null;
  const [mods, { createPromptArbiter }] = await Promise.all([Promise.all(row.map((f) => f())), import('../world/promptarbitercat.js')]);
  const seats = mods.map((m) => m.createSeat(host));
  const arb = createPromptArbiter(seats.flatMap((x) => x.sources));
  return {
    promptAt: (/** @type {import('../types/coop.js').XYZ} */ pos) => arb.promptAt(pos, 1),
    interact: () => arb.interact(1),
    carry(/** @type {number} */ dt, /** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player) { let held = false; for (const x of seats) { if (x.carry(dt, body, player)) { held = true; break; } } return held; },
    release(/** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player) { for (const x of seats) x.release(body, player); },
    get riding() { return seats.some((x) => !!x.riding?.()); },
    press: (/** @type {string} */ action) => seats.some((x) => !!x.press?.(action)),
    get onBoard() { return seats.some((x) => !!x.onBoard); },
    get stance() { return seats.map((x) => x.stance).find(Boolean) ?? null; },
    get over() { return seats.some((x) => !!x.over); },
    get leaping() { return seats.some((x) => !!(/** @type {{ leaping?: boolean }} */ (x).leaping)); }, // in the air onto or off a seat (game/rideleap.js)
  };
}
