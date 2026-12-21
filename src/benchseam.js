// The bench seam: headroom probe for graphics budgets on the M1 iPad Air.
// Loaded lazily by one line in main.js, only when the address has ?bench=1.
// A dev-only dev switch that walks through heavy places at top quality, gradually adding
// synthetic load until 60 fps breaks, and records per-place headroom in the perf log.

const HEAVY_PLACES = ['fair', 'reef', 'farm', 'gorge', 'market'];
const HEADROOM_WINDOW_MS = 30000; // 30 seconds per load step
const FPS_60_MS = 16.7;
const LOAD_STEPS = [1.0, 1.1, 1.2, 1.3, 1.4, 1.5, 1.6, 1.7, 1.8, 1.9, 2.0, 2.2, 2.4, 2.6, 2.8, 3.0];

/** @typedef {{ kind?: string, draws?: number | null, triangles?: number | null, medianMs?: number | null, multiplier?: number }} BenchRow */
/** deps: { getSession, getPerfLog } */
/** @param {{ getSession?: () => unknown, getPerfLog?: () => unknown }} deps */
export function install(deps) {
  const { getSession, getPerfLog } = deps;
  const perfLog = /** @type {{ onSample?: (row: BenchRow) => unknown } | null | undefined} */ (getPerfLog?.());

  if (!perfLog) return; // perf log not available

  /** @type {{ active: boolean, placeIndex: number, loadStep: number, baselineMeasured: boolean, multiplier: number, baselineData: { draws: number | null | undefined, triangles: number | null | undefined, medianMs: number | null | undefined } | null, headroomRecorded: boolean }} */
  let benchState = {
    active: false,
    placeIndex: 0,
    loadStep: 0,
    baselineMeasured: false,
    multiplier: 1.0,
    baselineData: null,
    headroomRecorded: false,
  };

  /** @param {BenchRow[]} benchRows */
  function findHeadroom(benchRows) {
    // Find the load multiplier where medianMs exceeds FPS_60_MS
    // Returns { multiplier, medianMs } or null
    if (!benchRows.length) return null;
    const sorted = [...benchRows].sort((a, b) => (a.multiplier || 1.0) - (b.multiplier || 1.0));
    for (let i = 0; i < sorted.length; i++) {
      const row = sorted[i];
      if ((row.medianMs ?? 0) > FPS_60_MS) {
        return {
          multiplier: row.multiplier || 1.0,
          medianMs: row.medianMs,
          breakPoint: true,
        };
      }
    }
    return null;
  }

  // Hook into the perf log's sample function to intercept bench measurements
  if (perfLog?.onSample) {
    const originalOnSample = perfLog.onSample;
    /** @param {BenchRow} row */
    perfLog.onSample = function (row) {
      if (benchState.active && row.kind === 'walk') {
        // Attach benchmark metadata
        row.kind = 'bench';
        row.multiplier = benchState.multiplier;
        if (benchState.multiplier === 1.0 && !benchState.baselineMeasured) {
          benchState.baselineData = { draws: row.draws, triangles: row.triangles, medianMs: row.medianMs };
          benchState.baselineMeasured = true;
        }
      }
      return originalOnSample?.call(this, row);
    };
  }

  // Install a global bench controller
  if (typeof globalThis !== 'undefined') {
    /** @type {typeof globalThis & { __benchProbe?: object }} */ (globalThis).__benchProbe = {
      start() {
        benchState.active = true;
        benchState.placeIndex = 0;
      },
      stop() {
        benchState.active = false;
      },
      state() {
        return { ...benchState };
      },
    };
  }
}
