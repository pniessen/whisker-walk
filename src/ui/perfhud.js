// In-game performance readout: fps, frame time, draw calls, the render
// knobs in effect and the adaptive Auto rung, so the owner can take a real
// baseline on desktop and on a phone before any graphics work. Off by
// default — the children never see it. Enabled by the Settings checkbox or
// a ?perf URL flag (main.js).
//
// formatPerfLines is pure and DOM-free so it unit-tests headless. The hook
// path (frameStart / frameEnd) allocates nothing: it only ticks typed-array
// stats and reuses one snapshot object. Strings are built only in the 500 ms
// text refresh, so measuring does not disturb what is being measured.
import { createFrameStats, createRenderCounter } from '../render/perfstats.js';
import { FLOOR_RUNG, BARE_RUNG } from '../render/quality.js';
import { escapeHtml } from '../game/util.js';

const REFRESH_MS = 500;
const DASH = '–';

const onOff = (/** @type {boolean} */ v) => (v ? 'on' : 'off');

export function formatPerfLines(/** @type {import('../types/ui-home.js').PerfSnapshot} */ s) {
  const f = s.frame;
  const hasData = s.fps > 0;
  const fps = hasData ? String(Math.round(s.fps)) : DASH;
  const ms = hasData ? s.frameMs.toFixed(1) : DASH;
  const worst = hasData ? s.worstMs.toFixed(1) : DASH;
  return [
    `${fps} fps · ${ms} ms · worst ${worst} ms (3 s)`,
    // The build stamp rides on this line (when given), so a ?perf screenshot
    // from a child's device says which build it came from.
    `cpu ${s.workMs.toFixed(1)} ms${s.build ? ` · build ${s.build}` : ''}`,
    `tier ${s.tierName} · setting ${s.quality} · touch ${s.coarse ? 'yes' : 'no'}`,
    `shadow ${s.shadowMapSize > 0 ? s.shadowMapSize : 'off'} · postFx ${onOff(s.postFx)} · normals ${onOff(s.normalMaps)}`,
    s.adapt,
    `px ratio ${+s.pixelRatio.toFixed(2)} · ${s.bufferW}×${s.bufferH} · strays ${s.strays}${s.bare ? ' · bare: sparkle effects off, fog ≤ 85 m, no edge smoothing' : ''}`,
    `draws ${f.calls} · shadow ${f.shadowCalls} · scene ${f.sceneCalls} · other ${f.otherCalls}`,
    `tris ${f.triangles.toLocaleString('en-US')} · scene passes ${f.sceneRenders}`,
    // Only in the iPhone and iPad app, which says what it is running on
    // (render/deviceprofile.js): the model, memory, heat and Low Power Mode.
    ...(s.device ? [s.device] : []),
  ];
}

// The adaptive-quality line, from game/adaptquality.js's status object.
// Built only in the 500 ms refresh, never per frame.
export function formatAdapt(/** @type {ReturnType<typeof import('../game/adaptquality.js').createQualityAdapter>['status'] | null | undefined} */ st) {
  if (!st) return DASH;
  if (st.mode === 'manual') return 'manual';
  if (st.mode === 'reduced-motion') return 'reduced motion';
  // ?rung=N: held there for the page load, nothing stepped or remembered.
  // The 30 fps cap is the step after the last rung (CAP_RUNG): shown as the
  // floor rung plus the cap, never as a seventh rung. The bottom rung past it
  // (BARE_RUNG) is named: 'bare' with its 30 fps pacer.
  const rung = (/** @type {number} */ r) => (r >= BARE_RUNG ? 'bare (lite, fewer pixels, no sparkle effects) + 30 fps cap'
    : `${Math.min(r, FLOOR_RUNG)}/${FLOOR_RUNG}${r > FLOOR_RUNG || (r === st.rung && st.cap30) ? ' + 30 fps cap' : ''}`);
  if (st.mode === 'forced') return `forced rung ${rung(st.rung)} (?rung)`;
  const start = st.startRung >= BARE_RUNG ? 'bare' : `${Math.min(st.startRung, FLOOR_RUNG)}${st.startRung > FLOOR_RUNG ? ' + cap' : ''}`;
  const base = `auto rung ${rung(st.rung)} · start ${start} (${st.startReason})`;
  return st.change ? `${base} · ${st.change}` : base;
}

// The diagnostics line (src/diagnostics.js): nothing at all while nothing has
// gone wrong, one line ("⚠ 3 errors ▸") once something has, and the last few
// entries, newest first, when that line is tapped open. Its own element, so
// the readout above it is never taller than before.
export const DIAG_SHOWN = 4;
const pad2 = (/** @type {number} */ n) => String(n).padStart(2, '0');
function clockOf(/** @type {number} */ ms) {
  const d = new Date(ms);
  return Number.isFinite(d.getTime()) ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}:${pad2(d.getSeconds())}` : '--:--:--';
}
// `earlier`: failures kept on this device from earlier loads (crashlog.js
// records), listed under this load's own, marked 'earlier'.
export function formatDiagHtml(/** @type {import('../types/ui-home.js').DiagEntry[]} */ entries, /** @type {number} */ total, /** @type {boolean} */ open, shown = DIAG_SHOWN, /** @type {import('../types/ui-home.js').EarlierEntry[]} */ earlier = []) {
  const hasNow = !!total && entries.length > 0;
  if (!hasNow && !earlier.length) return '';
  const earlyWord = earlier.length ? `${hasNow ? ' · ' : ''}${earlier.length} earlier` : '';
  const head = `<div class="diag-head">⚠ ${hasNow ? `${total} ${total === 1 ? 'error' : 'errors'}` : ''}${earlyWord} ${open ? '▾' : '▸'}</div>`;
  if (!open) return head;
  const earlyLines = earlier.slice(-shown).reverse().map((r) => {
    const where = r.file ? ` (${r.file}${r.line ? `:${r.line}` : ''})` : '';
    const times = r.count > 1 ? ` ×${r.count}` : '';
    return `<div class="diag-line">earlier · ${escapeHtml(r.kind)}${times} · ${escapeHtml(r.msg)}${escapeHtml(where)}</div>`;
  });
  const lines = !hasNow ? [] : entries.slice(-shown).reverse().map((e) => {
    const where = e.source ? ` (${e.source}${e.line ? `:${e.line}` : ''})` : '';
    const times = e.count > 1 ? ` ×${e.count}` : '';
    return `<div class="diag-line">${clockOf(e.time)} ${escapeHtml(e.kind)}${times} · ${escapeHtml(e.message)}${escapeHtml(where)}</div>`;
  });
  return head + lines.join('') + earlyLines.join('');
}

// The renderer's memory counts read at the last walk end (diagnostics.js
// noteMemory): one line under the failure line, or nothing before the first
// walk has ended. A count that creeps up walk after walk is a leak.
export function formatMemoryLine(/** @type {import('../types/ui-home.js').MemoryReading | null | undefined} */ r) {
  if (!r) return '';
  return `after last walk: ${r.geometries} geometries, ${r.textures} textures, ${r.programs} programs`;
}

export function createPerfHud(/** @type {{ renderer: import('three').WebGLRenderer, settings: ReturnType<typeof import('../settings.js').createSettings>, coarse?: boolean, adapter?: ReturnType<typeof import('../game/adaptquality.js').createQualityAdapter> | null, diagnostics?: import('../types/ui-home.js').PerfDiagnostics | null, build?: string }} */ { renderer, settings, coarse, adapter, diagnostics = /** @type {import('../types/ui-home.js').PerfDiagnostics | null} */ (null), build = '' }) {
  const stats = createFrameStats();
  const counter = createRenderCounter(renderer);
  // One snapshot object, refilled on each refresh, so formatPerfLines gets a
  // plain value bag without a fresh allocation per update.
  const snap = /** @type {import('../types/ui-home.js').PerfSnapshot} */ ({
    fps: 0, frameMs: 0, worstMs: 0, workMs: 0,
    tierName: '', quality: '', coarse: !!coarse,
    shadowMapSize: 0, postFx: false, normalMaps: false,
    pixelRatio: 1, bufferW: 0, bufferH: 0, strays: 0, bare: false,
    adapt: '',
    device: '',
    build: String(build || ''),
    frame: counter.frame,
  });

  let el = /** @type {HTMLElement} */ (/** @type {unknown} */ (null));
  let enabled = false;
  let startedAt = 0;
  let lastRefresh = 0;
  // The diagnostics line (and the memory line under it): drawn again only
  // when the record or the open state changed (diagnostics.version), and only
  // on the 500 ms refresh.
  let diagEl = /** @type {HTMLElement | null} */ (null);
  let diagDrawn = -1;
  let diagOpen = false;

  function refreshDiag() {
    if (!diagnostics || diagnostics.version === diagDrawn) return;
    diagDrawn = diagnostics.version;
    const memory = formatMemoryLine(diagnostics.memory().at(-1));
    const html = formatDiagHtml(diagnostics.entries(), diagnostics.total, diagOpen, DIAG_SHOWN, diagnostics.earlier?.() ?? [])
      + (memory ? `<div class="diag-line">${escapeHtml(memory)}</div>` : '');
    if (!html) { if (diagEl) diagEl.classList.add('hidden'); return; }
    if (!diagEl) {
      diagEl = document.createElement('div');
      diagEl.id = 'perf-diag';
      diagEl.setAttribute('role', 'button');
      diagEl.addEventListener('click', () => {
        diagOpen = !diagOpen;
        diagDrawn = -1;
        refreshDiag();
      });
      document.body.appendChild(diagEl);
    }
    diagEl.innerHTML = html;
    diagEl.classList.remove('hidden');
  }

  function ensureEl() {
    if (el) return el;
    el = document.createElement('div');
    el.id = 'perf-readout';
    el.className = 'hidden';
    document.body.appendChild(el);
    return el;
  }

  function setEnabled(/** @type {boolean} */ on) {
    on = !!on;
    if (on === enabled) return;
    enabled = on;
    if (on) {
      ensureEl();
      counter.install();
      stats.reset();
      lastRefresh = 0;
    } else {
      counter.uninstall();
      if (el) el.classList.add('hidden');
      if (diagEl) diagEl.classList.add('hidden');
      diagDrawn = -1; // drawn afresh when the readout comes back
    }
  }

  // session is passed in beside the timestamp (null at the home base, where
  // there is nothing to count and we only keep the frame clock honest).
  function frameStart(/** @type {number} */ now, /** @type {import('../types/ui-home.js').PerfSession | null} */ session) {
    if (!enabled) return;
    stats.tick(now);
    startedAt = now;
    if (session) counter.beginFrame(session.scene);
  }

  function frameEnd(/** @type {import('../types/ui-home.js').PerfSession | null} */ session, /** @type {number} */ now) {
    if (!enabled) return;
    if (!session) {
      el.classList.add('hidden');
      // The home screen too: a walk that ended on errors lands here.
      if (diagnostics && now - lastRefresh >= REFRESH_MS) { lastRefresh = now; refreshDiag(); }
      return;
    }
    counter.endFrame();
    stats.work(now - startedAt);
    if (now - lastRefresh < REFRESH_MS) return;
    lastRefresh = now;
    const tier = session.tier;
    snap.fps = stats.fps();
    snap.frameMs = stats.frameMs();
    snap.worstMs = stats.worstMs(now);
    snap.workMs = stats.workMs();
    // The label tells the rungs below LOW apart; their `name` is still 'low'.
    snap.tierName = tier?.label ?? tier?.name ?? '?';
    snap.quality = settings.get('quality');
    snap.shadowMapSize = tier?.shadowMapSize ?? 0;
    // Live, not tier.postFx: the adapter can drop the composer mid-walk.
    snap.postFx = !!session.useComposer;
    snap.normalMaps = !!tier?.normalMaps;
    snap.pixelRatio = renderer.getPixelRatio();
    snap.bare = !!adapter?.bareNow?.();
    snap.bufferW = renderer.domElement.width;
    snap.bufferH = renderer.domElement.height;
    snap.strays = /** @type {{ strays?: unknown[] } | undefined} */ (session.strayCats)?.strays?.length ?? 0;
    snap.adapt = formatAdapt(adapter?.status);
    snap.device = adapter?.status?.device ?? '';
    el.textContent = formatPerfLines(snap).join('\n');
    el.classList.remove('hidden');
    refreshDiag();
  }

  // Draws the diagnostics line now: for when the render loop has stopped
  // (main.js stopLoop) and frameEnd will not come again.
  function showDiagnostics() {
    if (enabled) refreshDiag();
  }

  return { setEnabled, frameStart, frameEnd, showDiagnostics, get enabled() { return enabled; } };
}
