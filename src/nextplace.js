// The one "where next" pointer (strategy review 2026-12, "one pointer"): after she has walked somewhere, ONE place she has not
// tried yet and can go to gets a soft ring on the Change place map and a gold dot on today's place card. Pure: it reads the
// world map's regions (src/worldmap.js) and state.walks, keeps nothing and adds no save field. It goes quiet once she has
// walked there, or has picked it as today's place, and the cue moves on to the next one; with none left it is gone.
// A place that follows the one she walked last (what that place opens) comes first, then the map's own order.

/** @param {{ walks?: Record<string, number>, area?: string } | null | undefined} state @param {{ areaId: string, locked?: boolean, selected?: boolean, owned?: boolean, canOpen?: boolean, price?: number, kind?: string }[]} regions @param {{ areas?: Record<string, { requires?: { area: string } }> } | null | undefined} catalog @returns {string | null} the areaId, or null */
export function nextPlaceId(state, regions, catalog) {
  const walks = state?.walks && typeof state.walks === 'object' ? state.walks : {};
  if (!Object.values(walks).some((v) => Number.isFinite(v) && v >= 1)) return null; // before her first walk the cue stays quiet
  const open = regions.filter((r) => !r.locked && !r.selected && !(Number(walks[r.areaId]) >= 1)
    && (r.owned || r.price === 0 || r.canOpen) && (r.kind === 'board' || r.kind === 'street' || r.kind === 'town'));
  const after = open.find((r) => catalog?.areas?.[r.areaId]?.requires?.area === state?.area);
  return (after ?? open[0])?.areaId ?? null;
}
