// Cat two on a skateboard (skateboard): the place's own boards (src/skate/boardsecond.js) as a seat of couch play. The skateboard's code is reached only through what the place's
// life already holds (`life.skate`), so this file fetches none of it, and until the boards are down it offers nothing.
export function createSeat(/** @type {import('../types/coop.js').SeatHost} */ host) {
  const rider = () => host.life?.skate?.second(host) ?? null;
  const source = {
    forCats: /** @type {const} */ ('two'),
    promptAt: (/** @type {import('../types/coop.js').XYZ | null | undefined} */ c) => rider()?.sources[0].promptAt(c) ?? null,
    interact: () => rider()?.sources[0].interact() ?? null,
  };
  return {
    sources: [source],
    riding: () => !!rider()?.riding(),
    get leaping() { return !!rider()?.leaping; },
    get onBoard() { const r = rider(); return !!r && (r.riding() || r.leaping); }, // no rival challenges it then (fights.js)
    get stance() { return rider()?.stance ?? null; },
    get over() { return !!rider()?.over; },
    press: (/** @type {string} */ action) => !!rider()?.press(action),
    carry: (/** @type {number} */ dt, /** @type {import('three').Object3D | null | undefined} */ body, /** @type {import('../types/coop.js').SeatPlayer | null | undefined} */ player) => !!rider()?.carry(dt, body, /** @type {import('../skate/boardsecond.js').Rider} */ (player)),
    release() { rider()?.release(); },
  };
}
