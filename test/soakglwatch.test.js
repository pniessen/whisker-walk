import { describe, it, expect } from 'vitest';
import { GL_GRACE_MS, GL_PERSIST_MS, createGlWatch, glChanged, glUnreadable, isHarness, TRANSIENT_HARNESS_KINDS } from '../scripts/soak/classify.mjs';
import { newQueue, recordResult } from '../scripts/soak/queue.mjs';
import { buildSummary } from '../scripts/soak/report.mjs';

const AMD = 'ANGLE (AMD, Vulkan 1.4.318 (AMD Radeon Pro WX 4100 (RADV POLARIS11) (0x000067E3)), radv)';
const SWIFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero) (0x0000C0DE)), SwiftShader driver)';
const good = { renderer: AMD, webgl2: true, readable: true };
const lost = { renderer: 'unknown', webgl2: false, readable: false };

// Replays a run: events are [seconds, glInfo]; a context loss at 100 s restored at 101 s (F3 restoreS 1).
function replay({ lane = 'amd', reads, loss = null, until }) {
  const w = createGlWatch({ lane, faultsF3: () => loss !== null });
  const history = [];
  const notes = [];
  let info = null;
  let bad = null;
  for (let t = 0; t <= until && !bad; t += 1) {
    const r = reads.find(([s]) => s === t);
    if (r) { info = r[1]; if (!history.length || history[history.length - 1] !== info) history.push(info); }
    const res = w.check({ now: t * 1000, glInfo: info, glHistory: history, lossAt: loss !== null && t >= loss ? loss * 1000 : null, restoreAt: loss !== null && t >= loss ? (loss + 1) * 1000 : null });
    if (res.note) notes.push([t, res.note]);
    bad = res.bad && { at: t, ...res.bad };
  }
  return { bad, notes };
}

describe('the GL identity after an injected context loss (2026-11-28 marathon false positive)', () => {
  it('F3 fires, the renderer reads unknown for 5 s, then the AMD string returns: clean, no harness kind', () => {
    const r = replay({ reads: [[0, good], [100, lost], [105, { ...good }]], loss: 100, until: 400 });
    expect(r.bad).toBeNull();
  });
  it('the unknown read right after the restore is not gl-wrong-gpu (the old verdict)', () => {
    const r = replay({ reads: [[0, good], [102, lost]], loss: 100, until: 130 });
    expect(r.bad).toBeNull();
  });
  it('unreadable 90 s after the last restore is gl-renderer-unreadable, with one info note first', () => {
    const r = replay({ reads: [[0, good], [100, lost]], loss: 100, until: 400 });
    expect(r.bad).toMatchObject({ kind: 'gl-renderer-unreadable' });
    expect(r.bad.at).toBeGreaterThanOrEqual(101 + GL_PERSIST_MS / 1000);
    expect(r.bad.at).toBeLessThanOrEqual(101 + 90);
    expect(r.notes).toHaveLength(1);
    expect(r.notes[0][0]).toBeGreaterThanOrEqual(101 + GL_GRACE_MS / 1000);
  });
  it('a new loss moves the 60 s clock', () => {
    const w = createGlWatch({ lane: 'amd' });
    const c = (now, lossAt, restoreAt) => w.check({ now, glInfo: lost, glHistory: [lost], lossAt, restoreAt });
    expect(c(100e3, 90e3, 91e3).bad).toBeNull();
    expect(c(140e3, 138e3, 139e3).bad).toBeNull();
    expect(c(150e3, 138e3, 139e3).bad).toBeNull(); // 11 s after the second restore, still a note only
    expect(c(200e3, 138e3, 139e3).bad).toMatchObject({ kind: 'gl-renderer-unreadable' });
  });
  it('a real software renderer is still gl-fallback within 30 s, after a restore too once the grace is over', () => {
    expect(replay({ reads: [[2, { renderer: SWIFT, webgl2: true, readable: true }]], until: 30 }).bad).toMatchObject({ kind: 'gl-fallback', at: 2 });
    const r = replay({ reads: [[0, good], [100, lost], [105, { renderer: SWIFT, webgl2: true, readable: true }]], loss: 100, until: 130 });
    expect(r.bad).toMatchObject({ kind: 'gl-fallback' });
    expect(r.bad.at).toBeLessThanOrEqual(101 + 30);
  });
  it('the wrong real GPU is still gl-wrong-gpu', () => {
    const intel = { renderer: 'ANGLE (Intel, Mesa Intel(R) UHD Graphics P630 (CFL GT2), OpenGL ES 3.2)', webgl2: true, readable: true };
    expect(replay({ reads: [[1, intel]], until: 10 }).bad).toMatchObject({ kind: 'gl-wrong-gpu' });
  });
  it('without any injected fault an unreadable read still needs 60 s to count', () => {
    expect(replay({ reads: [[0, good], [20, lost]], until: 70 }).bad).toBeNull();
    expect(replay({ reads: [[0, good], [20, lost]], until: 90 }).bad).toMatchObject({ kind: 'gl-renderer-unreadable' });
  });
  it('glUnreadable and glChanged: unknown is not a renderer, so it is not a change either', () => {
    expect(glUnreadable({ renderer: 'unknown' })).toBe(true);
    expect(glUnreadable({ renderer: 'unreadable: boom' })).toBe(true);
    expect(glUnreadable({ renderer: 'no webgl' })).toBe(false);
    expect(glUnreadable(good)).toBe(false);
    expect(glChanged([good, lost, { ...good }], false)).toBeNull();
    expect(glChanged([good, { renderer: SWIFT }], false)).toMatchObject({ kind: 'gl-renderer-changed' });
  });
  it('gl-renderer-unreadable is a harness kind and a known transient', () => {
    expect(isHarness('gl-renderer-unreadable')).toBe(true);
    expect(TRANSIENT_HARNESS_KINDS).toContain('gl-renderer-unreadable');
  });
});

describe('retries of a harness kind', () => {
  const jobs = [{ id: 'A01', lane: 'A', gpu: 'amd', minutes: 180 }, { id: 'A02', lane: 'A', gpu: 'amd', minutes: 4 }];
  const fresh = () => newQueue({ jobs, night: 'n', box: 'b', endAt: 'x' });
  it('a known transient GL kind is retried once, then the lane degrades', () => {
    let r = recordResult(fresh(), jobs[0], { code: 4, harnessKind: 'gl-renderer-unreadable' });
    expect(r.action).toBe('retry');
    r = recordResult(r.queue, jobs[0], { code: 4, harnessKind: 'gl-renderer-unreadable' });
    expect(r.action).toBe('degrade');
  });
  it('a harness kind that is not about the game is not retried: skipped, reported, next job', () => {
    const r = recordResult(fresh(), jobs[0], { code: 4, harnessKind: 'something-new' });
    expect(r.action).toBe('skip-harness');
    expect(r.queue.done).toContain('A01');
    expect(r.queue.skipped[0]).toMatchObject({ id: 'A01', reason: expect.stringContaining('not retried') });
  });
});

describe('a marathon that ends on a harness kind keeps its minutes', () => {
  const night = { box: 'b', lanes: [{ lane: 'A', gpu: 'amd' }], results: [], laneMinutes: { A: 180 } };
  const runOf = (kind, minutes) => ({
    result: { id: 'A01', lane: 'A', attempt: 1, code: 4, minutes, run: 'r1' },
    run: { status: 'harness', minutes, glInfo: { renderer: AMD }, harness: { kind, message: 'x' }, leak: { leak: false, findings: [] } },
    crash: null, harness: { kind, message: 'x' }, samples: [],
  });
  it('55 minutes on an unreadable renderer count as played; 55 minutes of the wrong GPU do not count for the lane', () => {
    const a = buildSummary({ night, runs: [runOf('gl-renderer-unreadable', 55)] });
    expect(a.minutes).toBe(55);
    expect(a.lanes.find((l) => l.lane === 'A').minutes).toBe(55);
    expect(a.harness[0]).toMatchObject({ kind: 'gl-renderer-unreadable', minutes: 55 });
    const b = buildSummary({ night, runs: [runOf('gl-wrong-gpu', 55)] });
    expect(b.minutes).toBe(55);
    expect(b.lanes.find((l) => l.lane === 'A').minutes).toBe(0);
  });
});
