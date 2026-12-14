// Session-only scene "seen" tracker: a Set of scene ids that have played in this session.
// Nothing is saved. Slice 2 will add a save field when format changes are approved.

const seen = new Set();

export function markSeen(/** @type {string} */ id) {
  seen.add(id);
}

export function isSeen(/** @type {string} */ id) {
  return seen.has(id);
}

export function getSeen() {
  return new Set(seen);
}
