// The jobs key (JOBS_KEY in jobflag.js), worked out from data so that two pull requests changing jobs in different places never touch the same line.
// Each job place has a pin, src/jobs/pins/<place>.json: a short hash of that place's recipes (test/jobskey.test.js checks it and says how to
// re-pin). The key is a hash of every pin plus JOBS_RULES, so it moves whenever any place's recipes move, and two builds with the same recipes agree.
// Bump JOBS_RULES (jobflag.js) by hand only when a RULE that all devices in a room must share changes (who gets a job, how one is picked).
/** FNV-1a, 32 bits: tiny and stable on every device (no crypto in start-up code). */
export function fnv1a(/** @type {string} */ s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h.toString(16).padStart(8, '0');
}
/** pins: { './pins/docks.json': 'a1b2c3d4', ... } as import.meta.glob gives them; rules: JOBS_RULES. */
export function jobsKeyOf(/** @type {Record<string, unknown>} */ pins, /** @type {number} */ rules) {
  const parts = Object.keys(pins).sort().map((p) => `${p.replace(/^.*\//, '').replace(/\.json$/, '')}=${String(pins[p])}`);
  return `j${fnv1a(`rules=${rules};${parts.join(';')}`)}`;
}
