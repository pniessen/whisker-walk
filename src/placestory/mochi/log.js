// Mochi's log (design 6.2): a device-only record of how the walks and the lesson went, so the first plays can be read after.
// Plain localStorage JSON, one row per walk and one per beat; never uploaded, no text of the child's. Same shape as the
// job log (src/jobs/joblog.js): { t, ..., at }.
export const KEY = 'whisker-walk-mochi-log';
const MAX = 200;

/** @param {Storage | undefined | null} [storage] */
export function createMochiLog(storage = globalThis.localStorage) {
  const read = () => {
    try {
      const v = JSON.parse(storage?.getItem(KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((e) => e && typeof e === 'object') : [];
    } catch { return []; }
  };
  const add = (/** @type {Record<string, unknown>} */ e) => {
    try {
      const all = read();
      all.push({ ...e, at: Date.now() });
      storage?.setItem(KEY, JSON.stringify(all.slice(-MAX)));
    } catch { /* no storage, or full: drop it */ }
  };
  return {
    // at the walk's end: was she greeted, how soon, how far they walked together, how often she was put back, the "look!"s
    walk: (/** @type {{ place: string, greeted: boolean, greetS: number, metres: number, putBack: number, looks: number, followed: number }} */ w) => add({ t: 'walk', ...w }),
    // one beat of the lesson: 'cant' | 'show' | 'try' | 'learned', with the seconds since the walk began and the half-steps
    beat: (/** @type {{ lesson: string, ev: string, secs: number, halves: number }} */ b) => add({ t: 'beat', ...b }),
    entries: read,
    clear() { try { storage?.removeItem(KEY); } catch { /* ignore */ } },
  };
}
