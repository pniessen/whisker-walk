// Session-only scene 'seen' set: the scene ids that have finished in this page load. It backs the save's seen bits (the story record's
// `seen` field, format 15, docs/save-format.md) for a scene that has just played, so a second play in the same page never
// starts again even if the save write is late. Nothing here is saved by itself: the record's bit is the save (scenes/run.js, host.js).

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
