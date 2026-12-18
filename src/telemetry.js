// The play and speed reports (docs/telemetry.md): a lazy chunk that src/boot/devicelogs.js loads only while
// "Send play and speed reports" is on (Settings; on by default), never under tests, never on the start-up path.
//
// It listens at the diagnostics tap (every track(), crumb and note kind, src/diagnostics.js) and at the walk frame,
// and sends rows to perf_reports, the same table as the daily speed summary, in five kinds:
//   'session'  one per start of the game: start-up time and how the LAST session ended (clean, crash, cut short);
//   'walk'     one per walk: place, length, load time, frame speed (fps min, median, low), memory, heat, how it ended;
//   'warn'     counts of problems that are not crashes (a save retried, audio blocked, a place that failed to load);
//   'use'      counts of places, sheets, buttons and jobs used;
//   'step'     one row per job step, story step, first-walk step, clan pick moment or trial attempt (R&D).
// Every row is rebuilt here from scratch: the columns are fixed, and `detail` is a flat object of short lower-case
// keys whose values are numbers, true/false or short lower-case content ids (cleanDetail; the table refuses anything
// else). Never a name, a code, a save, an id of a player or device, or anything typed.
//
// Limits: at most LIMITS.rows rows a session, at most LIMITS[kind] of each kind; counts and steps go out in batches
// (with the walk row at the walk's end, or when the page is hidden). The switch is read before every send: off sends
// nothing, not even the session row, and what happens while it is off is dropped, never kept for later. Offline or a failed send: the rows are dropped, never retried.
import { createGapTally } from './perflogcore.js';
import { PRODUCT, reportBuild } from './logsend.js';

export const TELEMETRY_KEY = 'whisker-walk-telemetry';
export const LIMITS = Object.freeze({ rows: 80, session: 1, walk: 24, step: 40, warn: 8, use: 8 });
export const CRASH_KINDS = Object.freeze(['frame', 'error', 'gl']);
export const STEP_KINDS = Object.freeze(['job-step', 'job', 'story', 'first-walk', 'clan-pick', 'trial']);
// The fields a step row may carry: which content (id), which step or part, how it went (out, at), how long (secs),
// how far the help ladder went (help, src/jobs/ladder.js rungs 0-3), how many tries (retries) and the job's size (steps).
export const STEP_FIELDS = Object.freeze(['id', 'step', 'part', 'out', 'at', 'secs', 'help', 'retries', 'steps']);
export const DETAIL_MAX_KEYS = 40;
export const DETAIL_MAX_TEXT = 560; // the object as JSON text; keeps the stored jsonb well under the table's 1 kB
const STEP_BATCH = 10;
const PAUSE_MS = 1000; // a longer gap is a hidden page, not a slow frame

const ID = /^[a-z0-9][a-z0-9._:-]{0,39}$/;
const KEY = /^[a-z0-9_:.-]{1,40}$/;
const THERMAL = ['nominal', 'fair', 'serious', 'critical'];
const PLACE = /^[a-z0-9][a-z0-9-]{0,23}$/;
const MODEL = /^[A-Za-z0-9,_-]{1,32}$/;
const TIER = /^[a-z0-9][a-z0-9 -]{0,15}$/;

const num = (v, lo, hi, digits = 1) => (typeof v === 'number' && Number.isFinite(v) && v >= lo && v <= hi
  ? Math.round(v * 10 ** digits) / 10 ** digits : null);
const txt = (v, re) => (typeof v === 'string' && re.test(v) ? v : '');

/** A content id made safe for a detail value or a count key: lower case, no spaces; '' when nothing is left. */
export function idOf(v) {
  if (typeof v !== 'string' && typeof v !== 'number') return '';
  const s = String(v).toLowerCase().replace(/[^a-z0-9._:-]/g, '').slice(0, 40);
  return ID.test(s) ? s : '';
}

/** A raw object -> the flat, bounded detail the table takes (docs/supabase-v16-telemetry.sql). Anything else is dropped. */
export function cleanDetail(raw) {
  /** @type {Record<string, string | number | boolean>} */
  const out = {};
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return out;
  let n = 0;
  let size = 2;
  for (const [k, v] of Object.entries(raw)) {
    if (n >= DETAIL_MAX_KEYS) break;
    if (!KEY.test(k)) continue;
    let val;
    if (typeof v === 'boolean') val = v;
    else if (typeof v === 'number' && Number.isFinite(v) && Math.abs(v) <= 1e9) val = Math.round(v * 1000) / 1000;
    else if (typeof v === 'string' && ID.test(v)) val = v;
    else continue;
    const add = JSON.stringify(k).length + JSON.stringify(val).length + 3;
    if (size + add > DETAIL_MAX_TEXT) break;
    size += add;
    out[k] = val;
    n += 1;
  }
  return out;
}

/** One perf_reports row. Only these columns; each one checked again here. */
export function reportRow(kind, f = {}, detail = {}) {
  /** @type {Record<string, unknown>} */ const fi = f;
  return {
    kind,
    product: PRODUCT,
    build: reportBuild(fi.build),
    device: txt(fi.device, MODEL),
    memory_gb: num(fi.memoryGB, 0.1, 4095, 1),
    app: fi.app === true,
    place: txt(fi.place, PLACE),
    rung: num(fi.rung, 0, 7, 0),
    tier: txt(fi.tier, TIER),
    median_ms: num(fi.medianMs, 0, 1000, 1),
    p95_ms: num(fi.p95Ms, 0, 1000, 1),
    slow_share: num(fi.slowShare, 0, 1, 3),
    thermal: THERMAL.includes(/** @type {string} */ (fi.thermal)) ? fi.thermal : 'nominal',
    low_power: fi.lowPower === true,
    draws: num(fi.draws, 0, 1e6, 0),
    triangles: num(fi.triangles, 0, 1e9, 0),
    first_frame_s: num(fi.firstFrameS, 0, 3600, 1),
    detail: cleanDetail(detail),
  };
}

function readState(storage) {
  try {
    const s = JSON.parse(storage?.getItem(TELEMETRY_KEY) ?? 'null');
    return s && typeof s === 'object' ? s : null;
  } catch { return null; }
}
function writeState(storage, st) {
  try { storage?.setItem(TELEMETRY_KEY, JSON.stringify(st)); } catch { /* nothing kept: the next start says 'none' */ }
}

/** The stored state of the last session -> how it ended: none (no record), clean, crash or cut (closed while open). */
export function previousEnd(st) {
  if (!st) return 'none';
  if (st.crash) return 'crash';
  return st.clean ? 'clean' : 'cut';
}

// The renderer's memory counts and the page's script memory where the browser tells it (Chrome): numbers only.
function memoryDetail(renderer) {
  const out = {};
  try {
    const m = renderer?.info?.memory;
    if (m) { out.geo = m.geometries; out.tex = m.textures; }
    const p = renderer?.info?.programs;
    if (Array.isArray(p)) out.progs = p.length;
    const heap = /** @type {{ memory?: { usedJSHeapSize?: number } }} */ (/** @type {unknown} */ (globalThis.performance))?.memory?.usedJSHeapSize;
    if (typeof heap === 'number') out.heap_mb = Math.round(heap / 1048576);
  } catch { /* none to tell */ }
  return out;
}

/** The fps over the last stretch of about a second: the slowest such stretch of a walk is its fps_min. */
function createSecondMeter() {
  let frames = 0;
  let span = 0;
  let min = Infinity;
  return {
    add(dt) {
      frames += 1;
      span += dt;
      if (span >= 1000) { min = Math.min(min, (frames * 1000) / span); frames = 0; span = 0; }
    },
    gap() { frames = 0; span = 0; },
    get min() { return Number.isFinite(min) ? Math.round(min * 10) / 10 : null; },
  };
}

/** One walk being measured. @param {unknown} session @param {number} at @param {number | null} loadMs @param {number | null} r @param {boolean} first @param {number} sinceBoot */
function newWalk(session, at, loadMs, r, first, sinceBoot) {
  const s = /** @type {{ areaId?: unknown } | null} */ (session);
  return {
    session, place: txt(s?.areaId, PLACE), start: at, loadMs, tally: createGapTally(), meter: createSecondMeter(), last: -1, errors: 0,
    rungFrom: r, rungNow: r, rungChanges: 0, nextRungCheck: 0, first, sinceBoot,
    drawsTally: createGapTally(), trisTally: createGapTally(), rungMin: r, rungMax: r,
    rungSecs: [0, 0, 0, 0, 0, 0, 0, 0], rungTimeStart: at, hitchCount: 0,
  };
}

/** @typedef {{ deviceMemory?: number, hardwareConcurrency?: number, maxTouchPoints?: number }} NavLike */

/**
 * enabled(): the switch, read before every send. send(table, rows) -> Promise (src/logsend.js reportSender).
 * now(): wall-clock ms (the tap's times are in it too). device(): the app's profile or null. rung(): { rung, tier }.
 * @param {{ enabled: () => boolean, send: (table: string, rows: object[]) => Promise<unknown>, storage?: any, now?: () => number,
 *   build?: string, isApp?: boolean, device?: () => any, rung?: () => { rung?: number, tier?: string }, renderer?: any, deviceClass?: string }} deps
 */
export function createTelemetry({ enabled, send, storage = null, now = () => Date.now(), build = '', isApp = false, device = () => null, rung = () => ({}), renderer = null, deviceClass = '' }) {
  const sent = { rows: 0, session: 0, walk: 0, step: 0, warn: 0, use: 0 };
  /** @type {Map<string, number>} */ const uses = new Map();
  /** @type {Map<string, number>} */ const warns = new Map();
  /** @type {object[]} */ let steps = [];
  /** @type {Map<string, number>} */ const stepAt = new Map(); // what:id -> time of its last event, for the time a step took
  /** @type {{ clean: boolean, crash: boolean, walk: object | null, sessionSecs?: number }} */ let st = { clean: false, crash: false, walk: null };
  let live = { thermal: 'nominal', lowPower: false };
  let loadAt = -1;
  let walksSeen = 0;
  const bootAt = now();
  /** @type {ReturnType<typeof newWalk> | null} */ let walk = null;
  /** @type {unknown} */ let ended = null; // the session a walk-end crumb has already closed
  /** @type {Set<string>} */ let placesSeen = new Set();
  /** @type {Set<string>} */ let placesReturned = new Set();
  let offlineAt = -1;
  let offlineSecs = 0;
  let glLost = 0;
  let loadFailCount = 0;

  const profile = () => { try { return device(); } catch { return null; } };
  const base = () => {
    const p = profile();
    const mem = p?.memoryGB ?? /** @type {NavLike | undefined} */ (globalThis.navigator)?.deviceMemory;
    return { build, device: p?.model ?? '', memoryGB: typeof mem === 'number' ? mem : null, app: isApp, thermal: live.thermal, lowPower: live.lowPower };
  };
  const on = () => { try { return enabled() === true; } catch { return false; } };
  const save = () => { if (on()) writeState(storage, st); };

  function readSessionsToday() {
    try {
      const key = 'whisker-walk-sessions-today';
      const data = JSON.parse(storage?.getItem?.(key) ?? 'null');
      if (!data || typeof data !== 'object' || typeof data.date !== 'string' || typeof data.count !== 'number') return 1;
      const today = new Date().toISOString().slice(0, 10);
      return data.date === today ? data.count + 1 : 1;
    } catch { return 1; }
  }

  function saveSessionsToday() {
    try {
      const key = 'whisker-walk-sessions-today';
      const today = new Date().toISOString().slice(0, 10);
      const data = JSON.parse(storage?.getItem?.(key) ?? 'null');
      const count = (data && typeof data === 'object' && data.date === today && typeof data.count === 'number') ? data.count + 1 : 1;
      storage?.setItem?.(key, JSON.stringify({ date: today, count }));
    } catch { /* nothing to save */ }
  }

  /** The switch is off: everything gathered and the stored record go. */
  function drop() {
    uses.clear(); warns.clear(); stepAt.clear(); steps = []; walk = null; loadAt = -1;
    st = { clean: false, crash: false, walk: null };
    try { storage?.removeItem?.(TELEMETRY_KEY); } catch { /* nothing to remove */ }
  }

  // Out: the switch first, then the per-kind and per-session caps. Rows over a cap are dropped, not queued.
  function out(rows) {
    if (!on()) { drop(); return 0; }
    const go = [];
    for (const r of rows) {
      if (!r || sent.rows >= LIMITS.rows || sent[r.kind] >= LIMITS[r.kind]) continue;
      sent.rows += 1;
      sent[r.kind] += 1;
      go.push(r);
    }
    if (go.length) Promise.resolve().then(() => send('perf_reports', go)).catch(() => {});
    return go.length;
  }

  function countRow(kind, map) {
    if (!map.size) return null;
    const detail = Object.fromEntries([...map.entries()].sort((a, b) => b[1] - a[1]));
    map.clear();
    return reportRow(kind, { ...base(), place: walk?.place ?? '' }, detail);
  }

  /** The walk so far as its row (end: home, other or cut). */
  /** @param {ReturnType<typeof newWalk>} w @param {string} end */
  function walkRow(w, end) {
    const r = rung();
    const med = w.tally.count ? w.tally.percentile(0.5) : null;
    const p95 = w.tally.count ? w.tally.percentile(0.95) : null;
    const p99 = w.tally.count ? w.tally.percentile(0.99) : null;
    const drawsMed = w.drawsTally.count ? w.drawsTally.percentile(0.5) : null;
    const drawsMax = w.drawsTally.count ? Math.round(w.drawsTally.percentile(1.0)) : null;
    const trisMed = w.trisTally.count ? w.trisTally.percentile(0.5) : null;
    const trisMax = w.trisTally.count ? Math.round(w.trisTally.percentile(1.0)) : null;
    const walkSecs = (now() - w.start) / 1000;
    if (w.rungNow !== null && w.rungNow >= 0 && w.rungNow < 8) w.rungSecs[w.rungNow] += (now() - w.rungTimeStart) / 1000;
    const hitchesPm = walkSecs > 0 ? Math.round((w.hitchCount * 60) / walkSecs) : 0;
    /** @type {Record<string, number | string | boolean | null>} */ const detail = {
      end, secs: Math.round(walkSecs), load_ms: w.loadMs, fps_min: w.meter.min,
      fps_med: med ? Math.round(10000 / med) / 10 : null, fps_low: p95 ? Math.round(10000 / p95) / 10 : null,
      p99_ms: p99 ? Math.round(p99 * 10) / 10 : null, hitches_pm: hitchesPm,
      frames: w.tally.count, errors: w.errors, rung_from: w.rungFrom, rung_changes: w.rungChanges,
      ...(w.first ? { since_boot_s: w.sinceBoot } : {}),
      ...memoryDetail(renderer),
    };
    for (let i = 0; i < 8; i += 1) {
      if (w.rungSecs[i] > 0) detail[`rung_secs_${i}`] = Math.round(w.rungSecs[i] * 10) / 10;
    }
    if (drawsMed !== null) detail.draws_med = Math.round(drawsMed);
    if (drawsMax !== null) detail.draws_max = drawsMax;
    if (trisMed !== null) detail.tris_med = Math.round(trisMed);
    if (trisMax !== null) detail.tris_max = trisMax;
    if (w.rungMin !== null) detail.rung_min = w.rungMin;
    if (w.rungMax !== null) detail.rung_max = w.rungMax;
    const scale = renderer?.getPixelRatio?.();
    if (typeof scale === 'number') detail.scale = Math.round(scale * 100) / 100;
    const canvas = renderer?.domElement;
    if (canvas && typeof canvas.width === 'number' && typeof canvas.height === 'number') {
      detail.px_w = canvas.width;
      detail.px_h = canvas.height;
    }
    return reportRow('walk', {
      ...base(), place: w.place, rung: r.rung, tier: r.tier, medianMs: med, p95Ms: p95, slowShare: w.tally.count ? w.tally.slowShare() : null,
      draws: drawsMed !== null ? Math.round(drawsMed) : null, triangles: trisMed !== null ? Math.round(trisMed) : null,
    }, detail);
  }

  function endWalk(end) {
    if (!walk) return;
    const rows = [walkRow(walk, end), countRow('use', uses), countRow('warn', warns), ...steps.splice(0)];
    ended = walk.session;
    walk = null;
    st.walk = null;
    save();
    out(rows.filter(Boolean));
  }

  function startWalk(session, at) {
    walksSeen += 1;
    const loadMs = loadAt >= 0 && at - loadAt < 600000 ? at - loadAt : null;
    walk = newWalk(session, at, loadMs, num(rung().rung, 0, 7, 0), walksSeen === 1, Math.round((at - bootAt) / 100) / 10);
    if (loadMs !== null && loadMs > 15000) bump(warns, 'load-fail');
    loadAt = -1;
    if (walk && walk.place) {
      placesSeen.add(walk.place);
      try {
        const seen = JSON.parse(storage?.getItem?.('whisker-walk-places-seen') ?? '[]');
        if (Array.isArray(seen) && !seen.includes(walk.place)) placesReturned.add(walk.place);
      } catch { /* no history */ }
    }
  }

  function stepRow(what, detail, at) {
    const d = detail && typeof detail === 'object' ? /** @type {Record<string, unknown>} */ (detail) : {};
    const key = `${what}:${idOf(d.id) || idOf(d.place) || ''}`;
    const prev = stepAt.get(key) ?? (walk ? walk.start : at);
    if (stepAt.size > 200) stepAt.clear();
    stepAt.set(key, at);
    const secs = typeof d.secs === 'number' ? d.secs : Math.round((at - prev) / 1000);
    // Only the step fields, and only values that already are content ids or numbers (cleanDetail): nothing is re-shaped to fit.
    const kept = Object.fromEntries(STEP_FIELDS.filter((k) => Object.hasOwn(d, k)).map((k) => [k, d[k]]));
    steps.push(reportRow('step', { ...base(), place: walk?.place ?? '' }, { what, ...kept, secs }));
    if (steps.length >= STEP_BATCH) out(steps.splice(0));
  }

  const bump = (map, k) => { const id = idOf(k); if (id) map.set(id, Math.min(1e6, (map.get(id) ?? 0) + 1)); };

  function onCrumb(c, at) {
    const [head, rest] = c.split(/:(.*)/);
    if (head === 'load') { loadAt = at; return; }
    if (c === 'walk-end') { endWalk('home'); return; }
    if (head === 'walk') bump(uses, `place:${rest}`);
    else if (head === 'gate' || head === 'ride' || head === 'card') bump(uses, c);
  }

  return {
    drop,
    /** The diagnostics tap (src/diagnostics.js setTap): name, detail, wall-clock time. Never throws. */
    tap(name, detail, at = now()) {
      try {
        if (!on()) return;
        if (name === 'crumb' && typeof detail === 'string') onCrumb(detail, at);
        else if (name === 'use') bump(uses, detail);
        else if (name === 'warn') bump(warns, detail);
        else if (name === 'note') {
          bump(warns, `note:${detail}`);
          if (CRASH_KINDS.includes(/** @type {string} */ (detail))) {
            if (walk) walk.errors += 1;
            if (!st.crash) { st.crash = true; save(); }
          }
        } else if (STEP_KINDS.includes(name)) stepRow(name, detail, at);
      } catch { /* a report is never a failure */ }
    },
    /** Once, when the chunk has loaded: the session row, and a walk the last session never finished (end 'cut'). */
    begin({ firstPaintMs = null, readyMs = null } = /** @type {{ firstPaintMs?: number | null, readyMs?: number | null }} */ ({})) {
      try {
        const p0 = profile();
        if (p0 && THERMAL.includes(p0.thermal)) live = { thermal: p0.thermal, lowPower: p0.lowPower === true };
        if (!on()) { drop(); return; } // switched off while this chunk was on its way
        const last = readState(storage);
        const prev = previousEnd(last);
        st = { clean: false, crash: false, walk: null };
        saveSessionsToday();
        save();
        const nav = /** @type {NavLike | undefined} */ (globalThis.navigator);
        const vw = globalThis.innerWidth;
        const vh = globalThis.innerHeight;
        const prevSessionSecs = last?.sessionSecs ?? null;
        const sessionsToday = readSessionsToday();
        const rows = [reportRow('session', { ...base(), tier: idOf(deviceClass), firstFrameS: typeof firstPaintMs === 'number' ? firstPaintMs / 1000 : null }, {
          prev, startup_ms: firstPaintMs, ready_ms: readyMs, cores: nav?.hardwareConcurrency, dpr: globalThis.devicePixelRatio,
          vw: typeof vw === 'number' ? Math.round(vw / 10) * 10 : null, vh: typeof vh === 'number' ? Math.round(vh / 10) * 10 : null,
          touch: (nav?.maxTouchPoints ?? 0) > 0, session_secs: prevSessionSecs, sessions_today: sessionsToday, ...memoryDetail(null),
        })];
        const cut = last?.walk;
        if (cut && typeof cut === 'object' && cut.kind === 'walk') rows.push(reportRow('walk', { ...cut, memoryGB: cut.memory_gb, medianMs: cut.median_ms, p95Ms: cut.p95_ms, slowShare: cut.slow_share, lowPower: cut.low_power }, { ...cut.detail, end: 'cut' }));
        out(rows);
      } catch { /* nothing sent */ }
    },
    /** Each walk frame (src/boot/walkframe.js through the perf log): the clock and the walk (null at home). */
    frame(t, session) {
      try {
        if (!on()) { walk = null; return; }
        if (!session) { ended = null; if (walk) endWalk('other'); return; }
        if (session === ended) return;
        if (!walk || walk.session !== session) { if (walk) endWalk('other'); startWalk(session, now()); }
        const w = /** @type {NonNullable<typeof walk>} */ (walk);
        const dt = t - w.last;
        if (w.last >= 0 && dt > 0 && dt <= PAUSE_MS) { w.tally.add(dt); w.meter.add(dt); if (dt > 100) w.hitchCount += 1; } else w.meter.gap();
        w.last = t;
        if (t >= w.nextRungCheck) {
          w.nextRungCheck = t + 1000;
          const r = num(rung().rung, 0, 7, 0);
          if (r !== null && w.rungNow !== null && r !== w.rungNow) {
            if (w.rungNow >= 0 && w.rungNow < 8) w.rungSecs[w.rungNow] += (t - w.rungTimeStart) / 1000;
            w.rungTimeStart = t;
            w.rungChanges += 1;
          }
          if (r !== null) w.rungNow = r;
          if (r !== null) { if (w.rungMin === null || r < w.rungMin) w.rungMin = r; if (w.rungMax === null || r > w.rungMax) w.rungMax = r; }
          const info = renderer?.info?.render;
          if (info && typeof info.calls === 'number') w.drawsTally.add(Math.max(0, info.calls));
          if (info && typeof info.triangles === 'number') w.trisTally.add(Math.max(0, info.triangles));
        }
      } catch { /* the walk goes on */ }
    },
    /** The app's 'whisker-device' event: heat and Low Power Mode. */
    onDevice(d) {
      if (!d || typeof d !== 'object') return;
      if (THERMAL.includes(d.thermal)) live = { ...live, thermal: d.thermal };
      if (typeof d.lowPower === 'boolean') live = { ...live, lowPower: d.lowPower };
    },
    onGLContextLoss() { glLost += 1; },
    onOnline() { if (offlineAt >= 0) { offlineSecs += (now() - offlineAt) / 1000; offlineAt = -1; } },
    onOffline() { if (offlineAt < 0) offlineAt = now(); },
    /** The page is hidden (the app sent away, the tab closed): the counts so far go, and an open walk is kept for the next start. */
    hidden() {
      try {
        st.clean = true;
        st.walk = walk ? walkRow(walk, 'cut') : null;
        st.sessionSecs = Math.round((now() - bootAt) / 1000);
        save();
        try {
          const allSeen = Array.from(placesSeen);
          if (allSeen.length > 0) storage?.setItem?.('whisker-walk-places-seen', JSON.stringify(allSeen));
        } catch { /* nothing to save */ }
        out([countRow('use', uses), countRow('warn', warns), ...steps.splice(0)].filter(Boolean));
      } catch { /* nothing sent */ }
    },
    /** Back on screen: the session is open again. */
    shown() { st.clean = false; st.walk = null; save(); },
    get sent() { return { ...sent }; },
  };
}

/**
 * The game's wiring (src/boot/devicelogs.js): the real sender, the switch, the page's hide and show.
 * @param {{ settings: any, storage: any, send: (table: string, rows: object[]) => Promise<unknown>, build?: string, isApp?: boolean,
 *   device?: () => any, rung?: () => any, renderer?: any, deviceClass?: string, firstPaintMs?: number | null, readyMs?: number | null, doc?: any }} o
 */
export function startTelemetry({ settings, storage, send, build, isApp, device, rung, renderer, deviceClass, firstPaintMs, readyMs, doc = globalThis.document }) {
  const tel = createTelemetry({ enabled: () => settings?.get?.('crashUpload') === true, send, storage, build, isApp, device, rung, renderer, deviceClass });
  tel.begin({ firstPaintMs, readyMs });
  try {
    doc?.addEventListener?.('visibilitychange', () => { if (doc.visibilityState === 'hidden') tel.hidden(); else tel.shown(); });
    globalThis.addEventListener?.('pagehide', () => tel.hidden());
  } catch { /* no page: nothing to watch */ }
  return tel;
}
