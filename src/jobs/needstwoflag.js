// "Needs two" moments in place jobs (src/jobs/needstwo.js), start-up side (tiny): ?needstwo=1 turns them on; off by default.
// In a room they happen only when every member advertises the same thing (roomProfile adds `needsTwo`), so one child never waits on a friend whose device shows nothing.
/** @type {boolean | null} */ let forced = null;
export function needsTwoOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('needstwo') === '1'; } catch { return false; }
}
export function setNeedsTwoForced(/** @type {boolean | null} */ v) { forced = v; }
// The room profile's field: nothing at all with the flag off, so such a profile is byte-identical to before.
export const needsTwoField = () => (needsTwoOn() ? { needsTwo: 1 } : {});
export const needsTwoAgreed = (/** @type {{ playerId?: string, needsTwo?: number }[] | undefined} */ roster, /** @type {string} */ selfId) => needsTwoOn() && (Array.isArray(roster) ? roster : []).every((m) => m?.playerId === selfId || m?.needsTwo === 1);
