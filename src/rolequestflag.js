// Role quests' switch (docs/superpowers/specs/2026-12-06-role-quests-design.md, section 8): OFF unless the address says ?rolequests=1,
// until the children have played the medicine cat. Start-up code, read at call time. A test forces it with setRoleQuestsForced.
/** @type {boolean | null} */ let forced = null;
export function roleQuestsOn() {
  if (forced !== null) return forced;
  try { return new URLSearchParams(globalThis.location?.search ?? '').get('rolequests') === '1'; } catch { return false; }
}
export function setRoleQuestsForced(/** @type {boolean | null} */ v) { forced = v; }
/** The five territories that have a clan (and a camp) to be a member or a guest of. */
export const CLAN_TERRITORIES = Object.freeze(['woods', 'river', 'moor', 'pines', 'gorge']);
