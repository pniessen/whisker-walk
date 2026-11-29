// A device-only record of where players got stuck in place jobs. Plain localStorage JSON; never uploaded.
const KEY = 'whisker-walk-job-log';
const MAX = 200;

export function createJobLog(storage = globalThis.localStorage) {
  const read = () => {
    try {
      const v = JSON.parse(storage?.getItem(KEY) ?? '[]');
      return Array.isArray(v) ? v.filter((e) => e && typeof e === 'object') : [];
    } catch { return []; }
  };
  const add = (e) => {
    try {
      const all = read();
      all.push({ ...e, at: Date.now() });
      storage?.setItem(KEY, JSON.stringify(all.slice(-MAX)));
    } catch { /* no storage, or full: drop it */ }
  };
  return {
    stepEnd: ({ job, step, secs, rung, retries }) => add({ t: 'step', job, step, secs, rung, retries }),
    jobEnd: ({ job, outcome }) => add({ t: 'job', job, outcome }),
    entries: read,
    clear() { try { storage?.removeItem(KEY); } catch { /* ignore */ } },
  };
}
