// Classification v2 (soak plan section 3E) and the GL identity check (gpu rev 2).
// Pure functions; the driver and the report use them, test/soakclassify.test.js pins them.

export const FATAL_KINDS = Object.freeze(['walk-ended', 'stuck-error', 'stuck-gl-unexpected', 'renderer-crashed', 'hang', 'never-started', 'reload-unexpected', 'resume-failed']);
export const NON_FATAL_KINDS = Object.freeze(['console-error', 'diag-note', 'external-request', 'expected-stuck']);
// Info events: an injected fault that was handled, reported but never a warning or a failure. (oom-emulated was fatal
// before 2026-11-28; the walk not coming back is the fatal part, as resume-failed.)
export const INFO_KINDS = Object.freeze(['oom-emulated']);
export const POST_RUN_KINDS = Object.freeze(['leak', 'perf-regression']);
// Harness problems: they stop the run (within 30 s; display-asleep within 90 s) but never count towards a build verdict.
export const HARNESS_KINDS = Object.freeze(['gl-fallback', 'gl-wrong-gpu', 'gl-renderer-changed', 'display-asleep']);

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
  const first = history[0].renderer;
  const hit = history.find((h) => h.renderer !== first);
  return hit ? { ok: false, kind: 'gl-renderer-changed', reason: `renderer changed from "${first}" to "${hit.renderer}"` } : null;
}

// What each --plant must come out as. 'lose' is not here: it must NOT be fatal.
export const PLANT_EXPECTED = Object.freeze({
  throw: 'console-error', 'frame-throw': 'walk-ended', hang: 'hang', crash: 'renderer-crashed', egress: 'external-request', fallback: 'gl-fallback', wronggpu: 'gl-wrong-gpu', leak: 'leak',
});

// Did the harness catch the planted fault? kinds: the kinds of everything the run recorded (normalized or not).
export function plantCaught(plant, kinds) {
  const got = kinds.map(normalizeKind);
  if (plant === 'lose') return !got.some(isFatal); // one context loss is survivable: the plant passes by NOT being fatal
  const want = PLANT_EXPECTED[plant];
  if (!want) return null;
  // a deliberate throw may be seen as a warning or as a diagnostics note
  return want === 'console-error' ? got.includes('console-error') || got.includes('diag-note') : got.includes(want);
}
