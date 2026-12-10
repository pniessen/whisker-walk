// =============================================================================
// PLACE JOBS: WHICH JOB A WALK GETS (pure core, task 2). No THREE, no DOM, no clock, no random number.
// Same sin-hash style as world/reeferrand.js (copied, not imported: that one is a lazy Reef chunk), with its own salt.
// In a room the pick depends on roomSeed only, so every co-walker gets the same job. Solo it depends on the visit count and skips the job done last time.
// =============================================================================

export const JOB_SALT = 0x6a0b5;

function hash01(/** @type {number} */ x, /** @type {number} */ z, /** @type {number} */ salt) {
  const h = Math.sin(x * 12.9898 + z * 78.233 + salt * 37.719) * 43758.5453;
  return h - Math.floor(h);
}
const keyOf = (/** @type {number | null | undefined} */ roomSeed, /** @type {number} */ visits) => {
  const solo = roomSeed === undefined || roomSeed === null;
  const a = solo ? Number(visits) || 0 : Number(roomSeed) % 9973;
  const b = solo ? 5 : (Number(roomSeed) >>> 4) % 7919;
  return [Number.isFinite(a) ? a : 0, Number.isFinite(b) ? b : 5];
};
const pickOf = (/** @type {number} */ a, /** @type {number} */ b, /** @type {number} */ salt, /** @type {number} */ n) => {
  const i = Math.floor(hash01(a, b, salt) * n);
  return Number.isFinite(i) ? Math.min(n - 1, Math.max(0, i)) : 0;
};

// pickJob(recipes, { roomSeed, visits, last, can }) -> recipe | null. `can(job)` filters (e.g. by job.needs); `last` is the id done on this device's previous walk here.
export function pickJob(/** @type {readonly Record<string, unknown>[] | null | undefined} */ recipes, /** @type {{ roomSeed?: number, visits?: number, last?: string, can?: (job: Record<string, unknown>) => boolean }} */ { roomSeed, visits = 0, last, can = () => true } = {}) {
  const ok = (Array.isArray(recipes) ? recipes : []).filter((j) => can(j));
  if (ok.length === 0) return null;
  const [a, b] = keyOf(roomSeed, visits);
  const i = pickOf(a, b, JOB_SALT, ok.length);
  const solo = roomSeed === undefined || roomSeed === null;
  if (!solo || ok.length < 2 || ok[i].id !== last) return ok[i];
  return ok[(i + 1) % ok.length];
}
