// Classification v2 (soak plan section 3E) and the GL identity check (gpu rev 2).
// Pure functions; the driver and the report use them, test/soakclassify.test.js pins them.

export const FATAL_KINDS = Object.freeze(['walk-ended', 'stuck-error', 'stuck-gl-unexpected', 'renderer-crashed', 'hang', 'never-started', 'reload-unexpected', 'resume-failed']);
export const NON_FATAL_KINDS = Object.freeze(['console-error', 'diag-note', 'external-request', 'expected-stuck']);
// Info events: an injected fault that was handled, reported but never a warning or a failure. (oom-emulated was fatal
// before 2026-11-28; the walk not coming back is the fatal part, as resume-failed.)
export const INFO_KINDS = Object.freeze(['oom-emulated', 'gl-identity-unreadable', 'expected-stuck-recovered']);
export const POST_RUN_KINDS = Object.freeze(['leak', 'perf-regression']);
// Harness problems: they stop the run (within 30 s; display-asleep within 90 s) but never count towards a build verdict.
export const HARNESS_KINDS = Object.freeze(['gl-fallback', 'gl-wrong-gpu', 'gl-renderer-changed', 'gl-renderer-unreadable', 'display-asleep', 'frames-frozen', 'box-overloaded']);
// Harness kinds that are known transients of the lane's GPU: a second try on the same job is worth it, and twice moves the lane to
// software. Every other harness kind (display-asleep, an unknown one) is not about the game and not about luck: no retry, next job.
export const TRANSIENT_HARNESS_KINDS = Object.freeze(['gl-fallback', 'gl-wrong-gpu', 'gl-renderer-changed', 'gl-renderer-unreadable']);
// Harness kinds that say the GPU was NOT the lane's GPU while the run played: its minutes do not count for the lane. (An unreadable
// identity after a good boot read played on the lane's GPU as far as anyone knows, so those minutes do count.)
export const WRONG_LANE_KINDS = Object.freeze(['gl-fallback', 'gl-wrong-gpu', 'gl-renderer-changed', 'display-asleep']);

// A box that is itself saturated (long tasks take more than this share of the wall time) cannot tell a hung game from a slow machine.
export const OVERLOAD_RATIO = 0.12;
// lt: the page's { winMs, winLongMs, totalMs, totalLongMs } (last frame window and the whole run); the last window wins, the whole run is the fallback.
export function overloadRatio(lt) {
  if (!lt) return null;
  if (lt.winMs > 0 && Number.isFinite(lt.winLongMs)) return lt.winLongMs / lt.winMs;
  if (lt.totalMs > 0 && Number.isFinite(lt.totalLongMs)) return lt.totalLongMs / lt.totalMs;
  return null;
}
const AREA_TIMEOUT = /AreaLoadError[^\n]*timeout|Area [\w-]+: timeout/;
// A crash that only says "the machine was too busy": a page that stopped answering (hang), or the game's own area-load timer running out
// (AreaLoadError ... timeout, surfaced as a walk-ended or stuck-error), while long tasks ate more than OVERLOAD_RATIO of the time and no fault
// was being injected. Returns the harness crash that replaces it, or null (keep the original kind).
export function reclassifyOverload(crash, { lt = null, faultActive = false } = {}) {
  if (!crash || faultActive || crash.harness) return null;
  const texts = [crash.message, ...(crash.entries ?? []).map((e) => e?.message)].filter(Boolean).join('\n');
  const hang = crash.kind === 'hang';
  const area = ['walk-ended', 'stuck-error', 'hang'].includes(crash.kind) && AREA_TIMEOUT.test(texts);
  if (!hang && !area) return null;
  const ratio = overloadRatio(lt);
  if (ratio === null || ratio <= OVERLOAD_RATIO) return null;
  return { kind: 'box-overloaded', harness: true, message: `${crash.kind} while the machine was saturated (long tasks ${Math.round(ratio * 100)}% of the time, over ${Math.round(OVERLOAD_RATIO * 100)}%): ${String(crash.message ?? '').slice(0, 200)}`, entries: [], was: crash.kind };
}

export const isInfo = (kind) => INFO_KINDS.includes(kind);
export const isFatal = (kind) => FATAL_KINDS.includes(kind);
export const isNonFatal = (kind) => NON_FATAL_KINDS.includes(kind);
export const isHarness = (kind) => HARNESS_KINDS.includes(kind);
// Does this kind count against the build? (fatal kinds and the after-run checks; not warnings, not harness problems)
export const countsTowardsVerdict = (kind) => isFatal(kind) || POST_RUN_KINDS.includes(kind);

// The kinds the page bot and the old driver used, mapped to v2. 'chrome-died' is the renderer-crashed family.
const LEGACY = Object.freeze({ error: 'console-error', rejection: 'console-error', diagnostics: 'diag-note', 'chrome-died': 'renderer-crashed' });
export const normalizeKind = (kind) => LEGACY[kind] ?? kind;

// The verdict for a list of records ({kind}): 'red' if any counts, else 'warn' if any warning, else 'green'.
export function verdict(records) {
  const kinds = records.map((r) => normalizeKind(r.kind));
  if (kinds.some(countsTowardsVerdict)) return 'red';
  if (kinds.some((k) => isNonFatal(k) || isHarness(k))) return 'warn';
  return 'green';
}

export const GPU_LANES = Object.freeze(['software', 'intel', 'amd', 'mac']);

const EXPECTED = Object.freeze({
  intel: /Intel/i, // any real Intel GPU: UHD, HD Graphics (Haswell), Iris, Iris Plus, Iris Xe; software and AMD are refused before and after this
  amd: /AMD|RADV|radeonsi|POLARIS/i,
  software: /SwiftShader/,
  mac: null, // anything that is not software
});

// The pattern a lane's renderer string must match (null for mac: anything real).
export function expectedRenderer(lane) {
  if (!(lane in EXPECTED)) throw new Error(`unknown gpu lane "${lane}"`);
  return EXPECTED[lane];
}

// SwiftShader / llvmpipe / lavapipe / software means no real GPU. Also true when there is no WebGL at all.
export function glIsSoftware(renderer) {
  if (typeof renderer !== 'string' || renderer === '' || /^(no webgl|unreadable)/i.test(renderer)) return true;
  return /swiftshader|llvmpipe|lavapipe|softpipe|software/i.test(renderer);
}

// A read that did not give a renderer string: the page could not read it (a lost context returns null, the bot says 'unknown'
// or 'unreadable: ...'). This is NOT a statement about the GPU. 'no webgl' is different: that is a real answer.
export function glUnreadable(info) {
  if (!info) return false;
  if (info.readable === false) return true;
  const r = info.renderer;
  return typeof r === 'string' && /^(unknown|unreadable)/i.test(r.trim());
}

// { ok, kind, reason }: kind is null, 'gl-fallback' or 'gl-wrong-gpu'.
export function glVerdict(lane, renderer) {
  const want = expectedRenderer(lane);
  const text = typeof renderer === 'string' ? renderer : '';
  if (lane === 'software') {
    if (want.test(text)) return { ok: true, kind: null, reason: '' };
    if (glIsSoftware(text)) return { ok: false, kind: 'gl-fallback', reason: `no WebGL on the software lane (${text || 'none'})` };
    return { ok: false, kind: 'gl-wrong-gpu', reason: `the software lane is on a real GPU: ${text}` };
  }
  if (glIsSoftware(text)) return { ok: false, kind: 'gl-fallback', reason: `${lane} lane drew in software or without WebGL2 (${text || 'none'})` };
  if (want && !want.test(text)) return { ok: false, kind: 'gl-wrong-gpu', reason: `${lane} lane expected ${want} but got ${text}` };
  return { ok: true, kind: null, reason: '' };
}

// Did the renderer string change during a run with nothing injected to explain it?
export function glChanged(history, faultsInjected = false) {
  if (faultsInjected || !Array.isArray(history) || history.length < 2) return null;
  const reads = history.filter((h) => !glUnreadable(h)); // an unreadable read is not a different renderer
  if (reads.length < 2) return null;
  const first = reads[0].renderer;
  const hit = reads.find((h) => h.renderer !== first);
  return hit ? { ok: false, kind: 'gl-renderer-changed', reason: `renderer changed from "${first}" to "${hit.renderer}"` } : null;
}

export const GL_GRACE_MS = 10e3; // after an injected context restore: no identity judgement at all
export const GL_PERSIST_MS = 60e3; // unreadable this long after the last restore, with no new loss: a real problem

// The GL identity check of the driver, as a pure state machine so a test can replay a run. One per run.
//   watch.check({ now, glInfo, glHistory, lossAt, restoreAt }) -> { bad, note, reread }
//     now: ms clock; glInfo: the page's latest read ({ renderer, webgl2, readable }); glHistory: every read;
//     lossAt / restoreAt: when the last injected context loss happened and when its restore is due (null: none yet).
//   bad: null or { kind, reason } (stops the run); note: null or a string (an info note, once per unreadable episode);
//   reread: true when the page should read the identity again now.
// Rules: while a loss is in progress or within GL_GRACE_MS after its restore nothing is judged (the old read stands);
// an unreadable read is never wrong-gpu or fallback, it is a note, and gl-renderer-unreadable only when it persists
// GL_PERSIST_MS after the last restore (or, with no fault injected, after the first unreadable read) with no new loss.
// A readable read is judged as before (software: gl-fallback, the other GPU: gl-wrong-gpu, a changed string: gl-renderer-changed).
export function createGlWatch({ lane, faultsF3 = () => false }) {
  let unreadableSince = null;
  let noted = false;
  return {
    check({ now, glInfo, glHistory = [], lossAt = null, restoreAt = null }) {
      const out = { bad: null, note: null, reread: false };
      if (!glInfo) return out;
      const inLoss = lossAt !== null && (restoreAt === null || now < restoreAt + GL_GRACE_MS);
      if (glUnreadable(glInfo)) {
        if (unreadableSince === null) unreadableSince = now;
        out.reread = !inLoss;
        if (inLoss) return out;
        if (!noted) { noted = true; out.note = `the GPU's renderer string could not be read (${glInfo.renderer}); judging it only if it stays unreadable ${GL_PERSIST_MS / 1000} s`; }
        const since = Math.max(unreadableSince, restoreAt ?? 0);
        if (now - since >= GL_PERSIST_MS) out.bad = { ok: false, kind: 'gl-renderer-unreadable', reason: `${lane} lane: the renderer string stayed unreadable for ${Math.round((now - since) / 1000)} s` };
        return out;
      }
      unreadableSince = null; noted = false;
      if (inLoss) return out;
      const v = glVerdict(lane, glInfo.renderer);
      if (!v.ok) { out.bad = v; return out; }
      if (lane !== 'software' && !glInfo.webgl2) { out.bad = { ok: false, kind: 'gl-fallback', reason: 'no WebGL2 on a hardware lane' }; return out; }
      out.bad = glChanged(glHistory, faultsF3());
      return out;
    },
  };
}

// What each --plant must come out as. 'lose' is not here: it must NOT be fatal.
export const PLANT_EXPECTED = Object.freeze({
  throw: 'console-error', 'frame-throw': 'walk-ended', hang: 'hang', crash: 'renderer-crashed', egress: 'external-request', fallback: 'gl-fallback', wronggpu: 'gl-wrong-gpu', leak: 'leak',
});

// Did the harness catch the planted fault? kinds: the kinds of everything the run recorded (normalized or not).
export function plantCaught(plant, kinds) {
  const got = kinds.map(normalizeKind);
  if (plant === 'stuck') return got.includes('expected-stuck') && !got.some(isFatal); // the designed notice must show, and be survived
  if (plant === 'lose') return !got.some(isFatal); // one context loss is survivable: the plant passes by NOT being fatal
  const want = PLANT_EXPECTED[plant];
  if (!want) return null;
  // a deliberate throw may be seen as a warning or as a diagnostics note
  return want === 'console-error' ? got.includes('console-error') || got.includes('diag-note') : got.includes(want);
}
