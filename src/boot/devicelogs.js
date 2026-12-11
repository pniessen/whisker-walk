// The crash log and the device performance log, started from init() in main.js (review F). Pure move, same order:
// both are lazy chunks that never block start-up; the perf log is not started under tests.

import { diagnostics } from '../diagnostics.js';
import { BUILD_STAMP } from '../buildstamp.js';
import { readDeviceProfile } from '../render/deviceprofile.js';

const deviceClass = () => ['phone', 'tablet', 'laptop', 'tv'].find((c) => document.documentElement.classList.contains(c)) ?? 'desktop';
const firstPaintMs = () => { const p = performance.getEntriesByName?.('first-contentful-paint')?.[0]; return p ? p.startTime : null; };

/** @param {import('../types/bootdeps.js').DeviceLogsDeps} d */
export function startDeviceLogs(d) {
  const { renderer, settings, storage, qualityAdapter, couchOn, getSession, setPerfLog, readyMs = performance.now() } = d;
  let perfUp = /** @type {Promise<ReturnType<typeof import('../perfupload.js').startPerfUpload>> | null} */ (null); // the performance upload (src/perfupload.js), made on the first row sent
  const rung = () => ({ rung: qualityAdapter.status?.rung, tier: String(getSession()?.tier?.label ?? getSession()?.tier?.name ?? '').toLowerCase().replace(/[^a-z0-9 -]/g, '').slice(0, 16) });
  const tel = startReports({ renderer, settings, storage, rung, readyMs });
  // The crash log (src/crashlog.js, its own small chunk): a sanitised copy of the last failures on this device, and,
  // only while "Send play and speed reports" is on in Settings, one upload per new failure. Never blocks start-up.
  import('../crashlog.js').then((m) => m.startCrashLog({
    diag: diagnostics,
    storage,
    settings,
    context: () => ({
      place: getSession()?.areaId ?? 'home',
      build: BUILD_STAMP,
      tier: `${deviceClass()}/${getSession()?.tier?.name ?? 'none'}`,
      couch: couchOn(),
      room: !!getSession()?.net,
    }),
    send: m.liveSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
  })).catch(() => {});
  // The device performance log (src/perflog.js): one small row about every 30 s of walking, kept on this device only.
  // Sent only while "Send play and speed reports" is on (src/perfupload.js); read from For grown-ups in Settings. Not started under tests.
  if (import.meta.env.MODE !== 'test') {
    import('../perflog.js').then((m) => {
      const perfLog = m.startPerfLog({
        storage,
        renderer,
        build: BUILD_STAMP,
        isApp: !!readDeviceProfile(window),
        // Only with "Send play and speed reports" on: the upload chunk (src/perfupload.js) takes each row.
        onSample: (row) => {
          if (settings.get('crashUpload') !== true) return;
          perfUp ??= import('../perfupload.js').then((u) => u.startPerfUpload({
            settings, storage, isApp: !!readDeviceProfile(window),
            send: u.livePerfSender({ url: import.meta.env.VITE_SUPABASE_URL, key: import.meta.env.VITE_SUPABASE_ANON_KEY }),
          }));
          perfUp.then((u) => u.offer(row)).catch(() => {});
        },
        device: () => readDeviceProfile(window),
        paint: () => { const ms = firstPaintMs(); return ms === null ? null : ms / 1000; },
        rung,
      });
      // The play and speed reports see the same walk frames and heat as the perf log (src/telemetry.js, once loaded).
      setPerfLog({ ...perfLog, frame: (t, s) => { perfLog.frame(t, s); tel.get()?.frame(t, s); }, onDevice: (e) => { perfLog.onDevice(e); tel.get()?.onDevice(e); } });
      perfLog.seed();
    }).catch(() => {});
  }
}

// The play and speed reports (src/telemetry.js, its own chunk; docs/telemetry.md). Until it is here, what happens waits
// in a short line (the diagnostics tap); it loads with the first thing that happens while "Send play and speed
// reports" is on (so switching it on later starts it too), never under tests. Off: it does not load and sends nothing,
// and nothing is kept for later: what waits here and the stored record (with an unfinished walk's row) are thrown away.
/** @param {Pick<import('../types/bootdeps.js').DeviceLogsDeps, 'renderer' | 'settings' | 'storage'> & { rung: () => object, readyMs: number }} d */
export function startReports({ renderer, settings, storage, rung, readyMs }) {
  /** @type {ReturnType<typeof import('../telemetry.js').startTelemetry> | null} */ let tel = null;
  let loading = false;
  /** @type {[string, unknown, number][]} */ const held = [];
  const off = () => settings.get('crashUpload') !== true;
  const forget = () => { held.length = 0; try { storage.removeItem?.('whisker-walk-telemetry'); } catch { /* nothing to remove */ } }; // TELEMETRY_KEY (src/telemetry.js): that chunk must not load while off
  const start = () => {
    if (loading || import.meta.env.MODE === 'test' || off()) return;
    loading = true;
    Promise.all([import('../telemetry.js'), import('../logsend.js')]).then(([m, s]) => {
      tel = m.startTelemetry({ settings, storage, send: s.reportSender(), build: BUILD_STAMP, isApp: !!readDeviceProfile(window), device: () => readDeviceProfile(window), rung, renderer, deviceClass: deviceClass(), firstPaintMs: firstPaintMs(), readyMs });
      const t = tel;
      diagnostics.setTap(t.tap);
      for (const e of held.splice(0)) t.tap(...e);
    }).catch(() => { loading = false; });
  };
  diagnostics.setTap((name, detail, at) => { if (off()) return; held.push([name, detail, at]); if (held.length > 60) held.shift(); start(); });
  settings.watch?.((key) => {
    if (key !== 'crashUpload') return;
    if (!off()) { tel?.shown(); return; } // on again: the session counts as open from here
    forget();
    tel?.drop();
  });
  if (off()) forget();
  start();
  return { get: () => tel };
}
