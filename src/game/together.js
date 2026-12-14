// Walking together pays both cats (fun review 2026-12, change 2). In a room, when a co-walker tips, knocks, digs up or collects a find of the
// place's canon (netevents.js applyRemoteEvent), this child's cat is paid the SAME once-a-walk award key too, so one find is one payout for each
// cat and nobody is "first". Nothing new goes on the wire (the events already existed) and nothing new is saved: each device writes only its own save.
//
// Which builds agree: each member's room profile carries `together` (TOGETHER_KEY). A device pays for a partner's find only while EVERY other
// member of the room carries the same key (togetherAgreed, re-checked at every roster sync in walknet.js, as place jobs and found outfits are), so
// a room with an older build in it stays the old first-come walk on every device, and nobody is paid for a find the other device would not pay back.
export const TOGETHER_KEY = 't1'; // bump when what is paid for together changes

// togetherAgreed(roster, selfId) -> true when every member other than this device's own carries this build's key. An empty room is just her: true.
export function togetherAgreed(/** @type {ReadonlyArray<{ playerId?: string, together?: unknown } | null | undefined> | null | undefined} */ roster, /** @type {string | undefined} */ selfId) {
  const others = Array.isArray(roster) ? roster.filter((m) => m?.playerId !== selfId) : [];
  return others.every((m) => m && m.together === TOGETHER_KEY);
}

// sharing(s, ev) -> true when a co-walker's find should pay this cat too: the room agrees, the sender is a drawn co-walker, and she is not a hidden visitor (ev.quiet).
export const sharing = (/** @type {{ together?: boolean, remotes?: { list: { playerId?: string }[] } }} */ s, /** @type {{ id?: string, quiet?: unknown }} */ ev) => s.together === true && !ev.quiet && !!s.remotes?.list.some((r) => r.playerId === ev.id);
