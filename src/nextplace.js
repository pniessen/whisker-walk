// The one "where next" pointer (strategy review 2026-12, "one pointer"): after a visit, ONE place she has not tried yet and can
// open gets a soft ring on the Change place map (src/ui/mappan.js, lazy) and a gold dot on today's place card. Pure: it reads the
// world map's regions (src/worldmap.js) and state.walks, keeps nothing and adds no save field. It goes quiet once she has walked
// there (a walk there counted) or has picked it (then it is owned, no longer openable), and the cue moves on to the next one, in
// the map's own order (her board's places first: the Woods, then what the Woods opens); with none left it is gone. Before her
// first walks every place is locked, so it is quiet then too. A gate place is drawn only once walked, and the island is not a
// region, so neither needs a test of its own.

/** Marks that one region `next` (the regions are the model's own, built fresh) and returns it (or undefined). @param {{ walks?: Record<string, number> } | null | undefined} state @param {{ areaId: string, canOpen?: boolean, next?: boolean }[]} regions */
export function markNext(state, regions) {
  const w = state?.walks ?? {};
  const r = regions.find((t) => t.canOpen && !(w[t.areaId] >= 1));
  if (r) r.next = true;
  return r;
}
