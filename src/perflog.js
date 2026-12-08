// The device performance log sampler (lazy chunk; main.js loads it after start-up and the For grown-ups
// settings load it on a tap). While a walk is on screen it keeps one tally of frame gaps (one add per frame) and,
// about every 30 s, writes ONE small row. Draw calls and triangles come from the Performance readout's counter
// when that is on, else from one measured frame at sample time. Nothing is sent from here: onSample hands each finished walk row to src/perfupload.js, which sends only when the grown-up's switch is on.
import { createRenderCounter } from './render/perfstats.js';
import {
  createGapTally, addRow, loadRows, saveRows, minuteStamp, cleanRow, SAMPLE_MS, MIN_FRAMES,
} from './perflogcore.js';

export * from './perflogcore.js';

const PAUSE_MS = 1000; // a longer gap is a backgrounded page, not a slow frame (perfstats.js does the same)

/**
 * deps: storage, renderer, build, now() clock, rung() -> { rung, tier }, device() -> the app's profile or null,
 * paint() -> seconds to the first paint or null, clock() the frame clock. Returns { frame, end, onDevice }.
 */
export function startPerfLog({ storage, renderer = /** @type {import('three').WebGLRenderer | null} */ (null), build = '', now = () => Date.now(), rung = () => ({}), device = /** @type {() => { memoryGB?: number | null, model?: string, thermal: string, lowPower: boolean } | null} */ (() => null), paint = /** @type {() => number | null} */ (() => null), isApp = false, onSample = /** @type {((row: unknown) => void) | null} */ (null), boot = () => performance.now(), clock = () => performance.now() }) {
  const tally = createGapTally();
  const launch = Math.floor(now() / 1000);
  let last = -1;
  let windowStart = -1;
  let place = '';
  let live = { thermal: 'nominal', lowPower: false };
  let counter = /** @type {ReturnType<typeof createRenderCounter> | null} */ (null);
  let pending = /** @type {Record<string, unknown> | null} */ (null);
  let firstWalkDone = false;
  // Main-thread time per frame, from frame() to end(): the whole frame's work (cpu) and the part inside the draw
  // call (draw). Read beside the frame gap: cpu near the gap means the processor holds the frame up; cpu well under
  // it means the graphics chip does. Same 1 ms bins, same windows, same frames as the gap tally.
  const work = createGapTally();
  const draw = createGapTally();
  let frameAt = -1;
  const resetAll = () => { tally.reset(); work.reset(); draw.reset(); };

  const profile = () => { try { return device(); } catch { return null; } };
  const mem = () => profile()?.memoryGB ?? (typeof /** @type {any} */ (globalThis.navigator)?.deviceMemory === 'number' ? /** @type {any} */ (globalThis.navigator).deviceMemory : null);
  const model = () => profile()?.model ?? '';
  const write = (row) => {
    const rows = addRow(loadRows(storage), row);
    saveRows(storage, rows);
    if (onSample && row.kind === 'walk') { try { onSample(rows[rows.length - 1]); } catch { /* the upload is optional */ } }
  };

  write({ kind: 'start', time: minuteStamp(now()), device: model(), build, memoryGB: mem(), app: isApp, firstFrameS: paint(), launch });

  function markFirstWalk() {
    if (firstWalkDone) return;
    firstWalkDone = true;
    const rows = /** @type {NonNullable<ReturnType<typeof loadRows>[number]>[]} */ (loadRows(storage));
    for (let i = rows.length - 1; i >= 0; i--) {
      if (rows[i].kind === 'start' && rows[i].launch === launch) {
        rows[i].firstWalkS = boot() / 1000;
        if (rows[i].firstFrameS === null) rows[i].firstFrameS = rows[i].firstWalkS;
        saveRows(storage, rows.map(cleanRow).filter(Boolean));
        return;
      }
    }
  }

  function finish(extra) {
    const p = pending;
    pending = null;
    if (!p) return;
    write({ ...p, ...extra });
  }

  // The graphics wait: on the one measured frame per window, after its draw, reading back ONE pixel blocks until the
  // graphics side has done everything sent so far (on iOS that includes WebKit's GPU process). Not gl.finish(): Chrome
  // returns from that at once (measured: 0.00 ms where a one-pixel read waited 201.7 ms). A wait near the frame gap
  // means graphics holds the frame up; a short one means the time goes somewhere else (the page's own work between
  // frames). One frame in 30 s is held up by it, never more.
  const pixel = new Uint8Array(4);
  function gpuWait() {
    try {
      const gl = renderer?.getContext?.();
      if (!gl || typeof gl.readPixels !== 'function') return null;
      const t0 = clock();
      gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, pixel);
      return clock() - t0;
    } catch { return null; }
  }

  function release() {
    if (counter) { try { counter.uninstall(); } catch { /* the renderer is gone */ } counter = null; }
  }

  function sample(nowMs, session) {
    const r = rung();
    const row = {
      kind: 'walk', time: minuteStamp(now()), device: model(), build, memoryGB: mem(), place,
      rung: r.rung, tier: r.tier ?? '', medianMs: tally.percentile(0.5), p95Ms: tally.percentile(0.95),
      slowShare: tally.slowShare(), frames: tally.count, thermal: live.thermal, lowPower: live.lowPower,
      cpuMs: work.count ? work.percentile(0.5) : null, cpuP95Ms: work.count ? work.percentile(0.95) : null,
      drawMs: draw.count ? draw.percentile(0.5) : null,
      pxRatio: renderer?.getPixelRatio?.() ?? null,
    };
    resetAll();
    windowStart = nowMs;
    const info = renderer?.info;
    if (!info) { write(row); return; }
    if (info.autoReset === false) {
      // The Performance readout's counter is running. It reset the counts at this frame's start (perfhud frameStart
      // runs first), so end() reads them after the draw, beside the wait.
      pending = row;
      return;
    }
    // Otherwise measure this one frame, then let go again.
    pending = row;
    try {
      counter = createRenderCounter(renderer);
      counter.install();
      counter.beginFrame(session.scene);
    } catch { release(); finish({ draws: 0, triangles: 0 }); }
  }

  return {
    /** At the start of each walk frame (after the 30 fps cap's skip), with the clock and the walk (null at home). */
    frame(nowMs, session) {
      if (pending) { const counted = !!counter; release(); finish(counted ? { draws: 0, triangles: 0 } : {}); } // the measured frame never finished: keep the row without counts or wait
      frameAt = -1; // a frame that threw before end() is not timed
      const prev = last;
      last = nowMs;
      if (!session) { windowStart = -1; return; }
      markFirstWalk();
      const id = session.areaId ?? '';
      if (id !== place || windowStart < 0) {
        if (windowStart >= 0 && tally.count >= MIN_FRAMES) sample(nowMs, session);
        resetAll();
        place = typeof id === 'string' ? id : '';
        windowStart = nowMs;
        return;
      }
      const dt = nowMs - prev;
      if (prev >= 0 && dt > 0 && dt <= PAUSE_MS) tally.add(dt);
      if (nowMs - windowStart >= SAMPLE_MS) {
        if (tally.count >= MIN_FRAMES) sample(nowMs, session);
        else { resetAll(); windowStart = nowMs; }
      }
      frameAt = nowMs;
    },
    /**
     * After the frame is drawn: times it (doneMs = the clock after the draw, drawMs = the clock just before it;
     * both optional) and finishes the one measured frame, if there is one.
     */
    end(doneMs, drawMs) {
      if (frameAt >= 0 && Number.isFinite(doneMs) && doneMs >= frameAt) {
        work.add(doneMs - frameAt);
        if (Number.isFinite(drawMs) && drawMs >= frameAt && drawMs <= doneMs) draw.add(doneMs - drawMs);
      }
      frameAt = -1;
      if (!pending) return;
      const gpuWaitMs = gpuWait();
      if (!counter) {
        const done = renderer?.info?.render;
        finish({ draws: done?.calls ?? null, triangles: done?.triangles ?? null, gpuWaitMs });
        return;
      }
      counter.endFrame();
      const { calls, triangles } = counter.frame;
      release();
      finish({ draws: calls, triangles, gpuWaitMs });
    },
    /** The app's 'whisker-device' event detail: heat and Low Power Mode. */
    onDevice(d) {
      if (!d || typeof d !== 'object') return;
      if (['nominal', 'fair', 'serious', 'critical'].includes(d.thermal)) live = { ...live, thermal: d.thermal };
      if (typeof d.lowPower === 'boolean') live = { ...live, lowPower: d.lowPower };
    },
    /** Take the app's current heat state as the starting point. */
    seed() {
      const p = profile();
      if (p) live = { thermal: p.thermal, lowPower: p.lowPower };
    },
  };
}
