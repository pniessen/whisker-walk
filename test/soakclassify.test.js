import { describe, it, expect } from 'vitest';
import { FATAL_KINDS, NON_FATAL_KINDS, HARNESS_KINDS, INFO_KINDS, countsTowardsVerdict, expectedRenderer, glChanged, glIsSoftware, glVerdict, isFatal, normalizeKind, overloadRatio, plantCaught, reclassifyOverload, verdict } from '../scripts/soak/classify.mjs';

const INTEL = 'ANGLE (Intel, Mesa Intel(R) UHD Graphics P630 (CFL GT2), OpenGL ES 3.2)';
const AMD_GL = 'ANGLE (AMD, AMD Radeon Pro WX 4100 (radeonsi polaris11 ACO), OpenGL ES 3.2)';
const AMD_VK = 'ANGLE (AMD, Vulkan 1.4.318 (AMD Radeon Pro WX 4100 (RADV POLARIS11) (0x000067E3)), radv)';
const SWIFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const INTEL_HD = 'ANGLE (Intel, Mesa Intel(R) HD Graphics 4400 (HSW GT2), OpenGL ES 3.2)';
const MAC_MINI = 'ANGLE (Intel Inc., Intel(R) Iris(TM) Graphics 5100, OpenGL 4.1)';
const MAC_METAL = 'ANGLE (Intel, ANGLE Metal Renderer: Intel(R) Iris(TM) Plus Graphics 655, Unspecified Version)';
const MAC_METAL2 = 'ANGLE Metal Renderer: Intel(R) Iris(TM) Plus Graphics';
const MAC = 'ANGLE (Intel Inc., Intel(R) Iris(TM) Plus Graphics 645, OpenGL 4.1)';

describe('glIsSoftware', () => {
  it('knows software renderers and missing WebGL', () => {
    expect(glIsSoftware(SWIFT)).toBe(true);
    expect(glIsSoftware('llvmpipe (LLVM 15.0.7, 256 bits)')).toBe(true);
    expect(glIsSoftware('no webgl')).toBe(true);
    expect(glIsSoftware(null)).toBe(true);
    for (const r of [INTEL, AMD_GL, AMD_VK, MAC]) expect(glIsSoftware(r)).toBe(false);
  });
});

describe('expectedRenderer', () => {
  it('has a pattern per hardware lane and null for mac', () => {
    expect(expectedRenderer('intel').test(INTEL)).toBe(true);
    expect(expectedRenderer('amd').test(AMD_GL)).toBe(true);
    expect(expectedRenderer('amd').test(AMD_VK)).toBe(true);
    expect(expectedRenderer('software').test(SWIFT)).toBe(true);
    expect(expectedRenderer('mac')).toBeNull();
    expect(() => expectedRenderer('nvidia')).toThrow();
  });
});

describe('glVerdict against real renderer strings', () => {
  const kind = (lane, r) => glVerdict(lane, r).kind;
  it('passes the right GPU on each lane', () => {
    expect(glVerdict('intel', INTEL).ok).toBe(true);
    expect(glVerdict('amd', AMD_GL).ok).toBe(true);
    expect(glVerdict('amd', AMD_VK).ok).toBe(true);
    expect(glVerdict('software', SWIFT).ok).toBe(true);
    expect(glVerdict('mac', MAC).ok).toBe(true);
  });
  it('software on a hardware lane is gl-fallback', () => {
    for (const lane of ['intel', 'amd', 'mac']) expect(kind(lane, SWIFT)).toBe('gl-fallback');
    expect(kind('amd', 'no webgl')).toBe('gl-fallback');
    expect(kind('amd', undefined)).toBe('gl-fallback');
  });
  it('the other real GPU is gl-wrong-gpu', () => {
    expect(kind('amd', INTEL)).toBe('gl-wrong-gpu');
    expect(kind('intel', AMD_GL)).toBe('gl-wrong-gpu');
    expect(kind('intel', AMD_VK)).toBe('gl-wrong-gpu');
    expect(kind('software', INTEL)).toBe('gl-wrong-gpu');
  });
  it('the intel lane takes every real Intel GPU the boxes have (HD 4400 was a false gl-wrong-gpu)', () => {
    for (const r of [INTEL, INTEL_HD, MAC_MINI, MAC_METAL, MAC_METAL2]) expect(glVerdict('intel', r)).toEqual({ ok: true, kind: null, reason: '' });
    expect(kind('intel', SWIFT)).toBe('gl-fallback');
    expect(kind('intel', 'ANGLE (Mesa, llvmpipe (LLVM 15.0.7, 256 bits), OpenGL ES 3.2)')).toBe('gl-fallback');
  });
  it('the amd lane still refuses every Intel string (the wronggpu plant)', () => {
    for (const r of [INTEL, INTEL_HD, MAC_MINI, MAC_METAL]) expect(kind('amd', r)).toBe('gl-wrong-gpu');
  });
  it('the mac lane takes anything that is not software', () => {
    for (const r of [MAC, MAC_MINI, MAC_METAL, MAC_METAL2, 'ANGLE (Apple, ANGLE Metal Renderer: Apple M2, Unspecified Version)']) expect(glVerdict('mac', r).ok).toBe(true);
    expect(kind('mac', SWIFT)).toBe('gl-fallback');
  });
  it('a missing GL on the software lane is gl-fallback', () => {
    expect(kind('software', 'no webgl')).toBe('gl-fallback');
  });
});

describe('glChanged', () => {
  it('flags a changed renderer only with no injected fault', () => {
    const h = [{ renderer: AMD_GL }, { renderer: AMD_GL }, { renderer: SWIFT }];
    expect(glChanged(h, false).kind).toBe('gl-renderer-changed');
    expect(glChanged(h, true)).toBeNull();
    expect(glChanged([{ renderer: AMD_GL }, { renderer: AMD_GL }], false)).toBeNull();
    expect(glChanged([], false)).toBeNull();
  });
});

describe('classification v2', () => {
  it('has the plan table', () => {
    expect([...FATAL_KINDS].sort()).toEqual(['hang', 'never-started', 'reload-unexpected', 'renderer-crashed', 'resume-failed', 'stuck-error', 'stuck-gl-unexpected', 'walk-ended']);
    expect([...NON_FATAL_KINDS].sort()).toEqual(['console-error', 'diag-note', 'expected-stuck', 'external-request']);
    expect([...HARNESS_KINDS].sort()).toEqual(['box-overloaded', 'display-asleep', 'frames-frozen', 'gl-fallback', 'gl-renderer-changed', 'gl-renderer-unreadable', 'gl-wrong-gpu']);
  });
  it('the emulated memory kill is an info event: never fatal, never a warning, never in the verdict; resume-failed is the fatal part', () => {
    expect(INFO_KINDS).toEqual(['oom-emulated', 'gl-identity-unreadable', 'expected-stuck-recovered']);
    expect(isFatal('oom-emulated')).toBe(false);
    expect(countsTowardsVerdict('oom-emulated')).toBe(false);
    expect(verdict([{ kind: 'oom-emulated' }])).toBe('green');
    expect(verdict([{ kind: 'oom-emulated' }, { kind: 'resume-failed' }])).toBe('red');
  });
  it('harness kinds and warnings never count towards the verdict', () => {
    for (const k of HARNESS_KINDS) { expect(countsTowardsVerdict(k)).toBe(false); expect(isFatal(k)).toBe(false); }
    for (const k of NON_FATAL_KINDS) expect(countsTowardsVerdict(k)).toBe(false);
    for (const k of [...FATAL_KINDS, 'leak', 'perf-regression']) expect(countsTowardsVerdict(k)).toBe(true);
  });
  it('maps the old kinds', () => {
    expect(normalizeKind('error')).toBe('console-error');
    expect(normalizeKind('rejection')).toBe('console-error');
    expect(normalizeKind('diagnostics')).toBe('diag-note');
    expect(normalizeKind('walk-ended')).toBe('walk-ended');
  });
  it('verdict: red, warn, green', () => {
    expect(verdict([])).toBe('green');
    expect(verdict([{ kind: 'error' }, { kind: 'external-request' }])).toBe('warn');
    expect(verdict([{ kind: 'gl-fallback' }])).toBe('warn');
    expect(verdict([{ kind: 'error' }, { kind: 'walk-ended' }])).toBe('red');
  });
  it('plantCaught matches each plant to its kind', () => {
    expect(plantCaught('frame-throw', ['walk-ended'])).toBe(true);
    expect(plantCaught('frame-throw', ['console-error'])).toBe(false);
    expect(plantCaught('throw', ['error'])).toBe(true);
    expect(plantCaught('egress', ['external-request'])).toBe(true);
    expect(plantCaught('crash', ['renderer-crashed'])).toBe(true);
    expect(plantCaught('fallback', ['gl-fallback'])).toBe(true);
    expect(plantCaught('wronggpu', ['gl-fallback'])).toBe(false);
    expect(plantCaught('leak', [])).toBe(false);
    expect(plantCaught('leak', ['leak'])).toBe(true);
    expect(plantCaught(null, [])).toBeNull();
  });
});

describe('box-overloaded', () => {
  const hang = { kind: 'hang', message: 'page answer timed out after 20000 ms', entries: [] };
  const busy = { winMs: 5000, winLongMs: 1500, totalMs: 100000, totalLongMs: 17000 };
  const calm = { winMs: 5000, winLongMs: 100, totalMs: 100000, totalLongMs: 2000 };
  it('is a harness kind, so it never counts towards a verdict or the crash count', () => {
    expect(HARNESS_KINDS).toContain('box-overloaded');
    expect(isFatal('box-overloaded')).toBe(false);
    expect(countsTowardsVerdict('box-overloaded')).toBe(false);
    expect(verdict([{ kind: 'box-overloaded' }])).toBe('warn');
  });
  it('overloadRatio uses the last window, else the whole run', () => {
    expect(overloadRatio(busy)).toBeCloseTo(0.3);
    expect(overloadRatio({ winMs: 0, winLongMs: 0, totalMs: 100000, totalLongMs: 17000 })).toBeCloseTo(0.17);
    expect(overloadRatio(null)).toBeNull();
  });
  it('a hang on a saturated box becomes box-overloaded', () => {
    const r = reclassifyOverload(hang, { lt: busy });
    expect(r).toMatchObject({ kind: 'box-overloaded', harness: true, was: 'hang' });
  });
  it('keeps hang when the box was calm, the ratio is unknown, or a fault was being injected', () => {
    expect(reclassifyOverload(hang, { lt: calm })).toBeNull();
    expect(reclassifyOverload(hang, { lt: null })).toBeNull();
    expect(reclassifyOverload(hang, { lt: busy, faultActive: true })).toBeNull();
    expect(reclassifyOverload(hang, { lt: { winMs: 5000, winLongMs: 600 } })).toBeNull(); // exactly 0.12 is not over
  });
  it('an area-load timeout surfaced as a walk-ended is reclassified the same way; other crashes never are', () => {
    const area = { kind: 'walk-ended', message: 'the Home again card showed', entries: [{ kind: 'error', message: 'AreaLoadError: Area park: timeout' }] };
    expect(reclassifyOverload(area, { lt: busy })).toMatchObject({ kind: 'box-overloaded' });
    expect(reclassifyOverload(area, { lt: calm })).toBeNull();
    expect(reclassifyOverload({ kind: 'walk-ended', message: 'x', entries: [{ message: 'TypeError: boom' }] }, { lt: busy })).toBeNull();
    expect(reclassifyOverload({ kind: 'renderer-crashed', message: 'died', entries: [] }, { lt: busy })).toBeNull();
    expect(reclassifyOverload({ kind: 'frames-frozen', harness: true, message: '', entries: [] }, { lt: busy })).toBeNull();
  });
});
