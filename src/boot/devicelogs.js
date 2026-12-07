// The crash log and the device performance log, started from init() in main.js (review F). Pure move, same order:
// both are lazy chunks that never block start-up; the perf log is not started under tests.

import { diagnostics } from '../diagnostics.js';
import { BUILD_STAMP } from '../buildstamp.js';
import { readDeviceProfile } from '../render/deviceprofile.js';

/** @param {import('../types/bootdeps.js').DeviceLogsDeps} d */
export function startDeviceLogs(d) {
  const { renderer, settings, storage, qualityAdapter, couchOn, getSession, setPerfLog } = d;
  let perfUp = /** @type {Promise<ReturnType<typeof import('../perfupload.js').startPerfUpload>> | null} */ (null); // the performance upload (src/perfupload.js), made on the first row sent
  // The crash log (src/crashlog.js, its own small chunk): a sanitised copy of the last failures on this device, and,
  // only if "Send crash reports" is switched on in Settings, one upload per new failure. Never blocks start-up.
  import('../crashlog.js').then((m) => m.startCrashLog({
    diag: diagnostics,
    storage,
    settings,
    context: () => ({
      place: getSession()?.areaId ?? 'home',
      build: BUILD_STAMP,
      tier: `${['phone', 'tablet', 'laptop', 'tv'].find((c) => document.documentElement.classList.contains(c)) ?? 'desktop'}/${getSession()?.tier?.name ?? 'none'}`,
      couch: couchOn(),
      room: !!getSession()?.net,
    }),
    send: m.liveSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
  })).catch(() => {});
  // The device performance log (src/perflog.js): one small row about every 30 s of walking, kept on this device only.
  // Sent only if the crash-report switch is on (src/perfupload.js); read from For grown-ups in Settings. Not started under tests.
  if (import.meta.env.MODE !== 'test') {
    import('../perflog.js').then((m) => {
      const perfLog = m.startPerfLog({
        storage,
        renderer,
        build: BUILD_STAMP,
        isApp: !!readDeviceProfile(window),
        // Only with "Send crash reports and performance numbers" on: the upload chunk (src/perfupload.js) takes each row.
        onSample: (row) => {
          if (settings.get('crashUpload') !== true) return;
          perfUp ??= import('../perfupload.js').then((u) => u.startPerfUpload({
            settings, storage, isApp: !!readDeviceProfile(window),
            send: u.livePerfSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
          }));
          perfUp.then((u) => u.offer(row)).catch(() => {});
        },
        device: () => readDeviceProfile(window),
        paint: () => { const p = performance.getEntriesByName?.('first-contentful-paint')?.[0]; return p ? p.startTime / 1000 : null; },
        rung: () => ({ rung: qualityAdapter.status?.rung, tier: String(getSession()?.tier?.label ?? getSession()?.tier?.name ?? '').toLowerCase().replace(/[^a-z0-9 -]/g, '').slice(0, 16) }),
      });
      setPerfLog(perfLog);
      perfLog.seed();
    }).catch(() => {});
  }
}
