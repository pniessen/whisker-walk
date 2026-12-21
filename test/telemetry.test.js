// The play and speed reports (src/telemetry.js, src/logsend.js, the diagnostics tap; docs/telemetry.md).
import { describe, it, expect, vi } from 'vitest';
import { memoryStorage } from './helpers/storage.js';
import { readSource } from './helpers/readsrc.js';
import { createTelemetry, startTelemetry, cleanDetail, reportRow, previousEnd, TELEMETRY_KEY, LIMITS } from '../src/telemetry.js';
import { postReport, productOf, reportBuild, PRODUCTS } from '../src/logsend.js';
import { createDiagnostics } from '../src/diagnostics.js';

const COLUMNS = ['app', 'build', 'detail', 'device', 'draws', 'first_frame_s', 'kind', 'low_power', 'median_ms', 'memory_gb', 'p95_ms', 'place', 'product', 'rung', 'slow_share', 'thermal', 'tier', 'triangles'];
const flush = () => new Promise((r) => setTimeout(r, 0));

function make(over = {}) {
  const sent = [];
  let clock = 1_000_000;
  let on = true;
  const storage = over.storage ?? memoryStorage();
  const send = vi.fn(async (table, rows) => { for (const r of rows) sent.push({ table, ...r }); });
  const tel = createTelemetry({ enabled: () => on, send, storage, now: () => clock, build: 'abc1234 · 2026-12-06', rung: () => ({ rung: 2, tier: 'high' }), ...over });
  return { tel, sent, send, storage, tick: (ms) => { clock += ms; }, at: () => clock, off: () => { on = false; } };
}

// A walk of n frames, 16.7 ms apart, starting with the load mark and ending with the walk-end crumb.
function walk(t, { place = 'woods', frames = 600, end = true } = {}) {
  const session = { areaId: place };
  t.tel.tap('crumb', `load:${place}`, t.at());
  t.tick(1800);
  t.tel.tap('crumb', `walk:${place}`, t.at());
  let ms = 0;
  for (let i = 0; i < frames; i++) { t.tel.frame(ms, session); ms += 16.7; t.tick(17); }
  if (end) t.tel.tap('crumb', 'walk-end', t.at());
  return session;
}

describe('the switch', () => {
  it('off sends nothing at all: not the session row, not a walk, not a count, not a step', async () => {
    const t = make({ enabled: () => false });
    t.tel.begin({ firstPaintMs: 500, readyMs: 900 });
    t.tel.tap('use', 'sheet:menu');
    t.tel.tap('job-step', { id: 'woods-carry', step: 0, out: 'done' });
    walk(t);
    t.tel.hidden();
    await flush();
    expect(t.send).not.toHaveBeenCalled();
  });
  it('read before every send: switched off mid-walk, the walk row is not sent', async () => {
    const t = make();
    t.tel.begin();
    await flush();
    expect(t.sent.map((r) => r.kind)).toEqual(['session']);
    walk(t, { end: false });
    t.off();
    t.tel.tap('crumb', 'walk-end', t.at());
    await flush();
    expect(t.sent.map((r) => r.kind)).toEqual(['session']);
  });
  it('startTelemetry reads the same crashUpload setting as Settings and the Board menu', async () => {
    const send = vi.fn(async () => {});
    const doc = { addEventListener() {}, visibilityState: 'visible' };
    startTelemetry({ settings: { get: (k) => (k === 'crashUpload' ? false : undefined) }, storage: memoryStorage(), send, doc });
    await flush();
    expect(send).not.toHaveBeenCalled();
    startTelemetry({ settings: { get: (k) => (k === 'crashUpload' ? true : undefined) }, storage: memoryStorage(), send, doc });
    await flush();
    expect(send).toHaveBeenCalledTimes(1);
  });
  it('the chunk is loaded only while the switch is on, and never under tests (src/boot/devicelogs.js)', () => {
    const src = readSource('src/boot/devicelogs.js');
    expect(src).toMatch(/if \(loading \|\| import\.meta\.env\.MODE === 'test' \|\| off\(\)\) return;/);
    expect(src).toMatch(/const off = \(\) => settings\.get\('crashUpload'\) !== true;/);
  });
});

describe('the session row', () => {
  it('says how the last session ended: none, clean (hidden), crash, or cut (closed while open)', async () => {
    const storage = memoryStorage();
    const prevs = [];
    for (const step of ['none', 'hide', 'crash', 'nothing']) {
      const t = make({ storage });
      t.tel.begin({ firstPaintMs: 640.25, readyMs: 1200 });
      await flush();
      prevs.push(t.sent[0].detail.prev);
      if (step === 'hide') t.tel.hidden();
      if (step === 'crash') t.tel.tap('note', 'frame');
    }
    expect(prevs).toEqual(['none', 'cut', 'clean', 'crash']);
    const t = make({ storage });
    t.tel.begin();
    await flush();
    expect(t.sent[0].detail.prev).toBe('cut');
    expect(previousEnd(null)).toBe('none');
  });
  it('carries start-up time, the product and the build word, and nothing about the player', async () => {
    const t = make({ deviceClass: 'tablet', isApp: true, device: () => ({ model: 'iPad7,11', memoryGB: 2.9 }) });
    t.tel.begin({ firstPaintMs: 640.25, readyMs: 1200 });
    await flush();
    const r = t.sent[0];
    expect(Object.keys(r).filter((k) => k !== 'table').sort()).toEqual(COLUMNS);
    expect(r).toMatchObject({ table: 'perf_reports', kind: 'session', product: 'web', build: 'abc1234.2026-12-06', device: 'iPad7,11', memory_gb: 2.9, app: true, tier: 'tablet', first_frame_s: 0.6 });
    expect(r.detail).toMatchObject({ prev: 'none', startup_ms: 640.25, ready_ms: 1200 });
  });
});

describe('the walk row', () => {
  it('one row per walk, with place, length, load time, fps and how it ended; the counts ride along', async () => {
    const t = make();
    t.tel.begin();
    t.tel.tap('use', 'sheet:menu');
    t.tel.tap('use', 'sheet:menu');
    t.tel.tap('warn', 'save-retry');
    walk(t, { place: 'woods', frames: 600 });
    await flush();
    const kinds = t.sent.map((r) => r.kind);
    expect(kinds).toEqual(['session', 'walk', 'use', 'warn']);
    const w = t.sent[1];
    expect(w).toMatchObject({ place: 'woods', rung: 2, tier: 'high', median_ms: 16.5, p95_ms: 16.5, slow_share: 0, draws: null, triangles: null });
    expect(w.detail).toMatchObject({ end: 'home', load_ms: 1800, frames: 599, fps_med: 60.6, fps_low: 60.6, errors: 0, rung_changes: 0, since_boot_s: 1.8, rung_min: 2, rung_max: 2 });
    expect(w.detail.fps_min).toBeGreaterThan(59);
    expect(w.detail.secs).toBe(10);
    expect(t.sent[2].detail).toEqual({ 'sheet:menu': 2, 'place:woods': 1 });
    expect(t.sent[3].detail).toEqual({ 'save-retry': 1 });
  });
  it('frames after the walk-end crumb (the summary card) do not start a second walk', async () => {
    const t = make();
    const session = walk(t);
    for (let i = 0; i < 50; i++) t.tel.frame(20000 + i * 16, session);
    t.tel.frame(30000, null);
    await flush();
    expect(t.sent.filter((r) => r.kind === 'walk').length).toBe(1);
  });
  it('a walk the page was closed in is kept when hidden and sent at the next start as end "cut"', async () => {
    const storage = memoryStorage();
    const a = make({ storage });
    a.tel.begin();
    walk(a, { place: 'reef', end: false });
    a.tel.hidden();
    expect(JSON.parse(storage.getItem(TELEMETRY_KEY)).walk.place).toBe('reef');
    const b = make({ storage });
    b.tel.begin();
    await flush();
    const cut = b.sent.find((r) => r.kind === 'walk');
    expect(cut).toMatchObject({ place: 'reef', detail: expect.objectContaining({ end: 'cut' }) });
  });
  it('counts frame errors on the walk, and a crash marks the session', () => {
    const storage = memoryStorage();
    const t = make({ storage });
    t.tel.begin();
    walk(t, { end: false });
    t.tel.tap('note', 'frame');
    t.tel.tap('note', 'save');
    expect(JSON.parse(storage.getItem(TELEMETRY_KEY)).crash).toBe(true);
  });
});

describe('R&D step rows', () => {
  it('one row per job step, story step, first-walk step, clan moment and trial, keyed by content ids, timed', async () => {
    const t = make();
    t.tel.begin();
    const session = walk(t, { place: 'woods', frames: 10, end: false });
    t.tel.tap('first-walk', { step: 2 }, t.at());
    t.tick(5000);
    t.tel.tap('first-walk', { step: 3 }, t.at());
    t.tel.tap('job-step', { id: 'woods-carry', step: 1, out: 'left', secs: 41, help: 2, retries: 1 }, t.at());
    t.tel.tap('trial', { id: 'long-leap-roofs', out: 'time', secs: 30 }, t.at());
    t.tel.tap('clan-pick', { at: 'card', id: 'river' }, t.at());
    t.tel.tap('story', { id: 'woods', step: 2, out: 'step' }, t.at());
    t.tel.frame(99999, session);
    t.tel.tap('crumb', 'walk-end', t.at());
    await flush();
    const steps = t.sent.filter((r) => r.kind === 'step').map((r) => r.detail);
    expect(steps.map((d) => d.what)).toEqual(['first-walk', 'first-walk', 'job-step', 'trial', 'clan-pick', 'story']);
    expect(steps[1]).toMatchObject({ step: 3, secs: 5 });
    expect(steps[2]).toMatchObject({ id: 'woods-carry', step: 1, out: 'left', secs: 41, help: 2, retries: 1 });
    expect(t.sent.filter((r) => r.kind === 'step').every((r) => r.place === 'woods')).toBe(true);
  });
  it('a name, typed text or a code in a detail never gets through', async () => {
    const t = make();
    t.tel.begin();
    t.tel.tap('job-step', { id: 'Mittens the Brave', name: 'Mittens', code: 'ABCD-1234', step: 1 });
    t.tel.tap('story', { id: 'woods', out: 'Typed Text', step: 2 });
    t.tel.hidden();
    await flush();
    const text = JSON.stringify(t.sent);
    expect(text).not.toMatch(/mittens|abcd|typed|name"|code"/i);
    expect(t.sent.filter((r) => r.kind === 'step').map((r) => r.detail)).toEqual([{ what: 'job-step', step: 1, secs: 0 }, { what: 'story', id: 'woods', step: 2, secs: 0 }]);
  });
});

describe('limits', () => {
  it('at most LIMITS[kind] of each kind and LIMITS.rows in all, per session', async () => {
    const t = make();
    t.tel.begin();
    for (let i = 0; i < 60; i++) { t.tel.tap('use', `btn:b${i}`); walk(t, { frames: 5 }); }
    for (let i = 0; i < 100; i++) t.tel.tap('job-step', { id: 'woods-carry', step: i });
    t.tel.hidden();
    await flush();
    const by = (k) => t.sent.filter((r) => r.kind === k).length;
    expect(by('walk')).toBe(LIMITS.walk);
    expect(by('use')).toBe(LIMITS.use);
    expect(by('step')).toBeLessThanOrEqual(LIMITS.step);
    expect(t.sent.length).toBeLessThanOrEqual(LIMITS.rows);
  });
  it('a send that fails is dropped: no retry', async () => {
    const send = vi.fn(async () => { throw new Error('offline'); });
    const t = make({ send });
    t.tel.begin();
    walk(t);
    await flush();
    expect(send).toHaveBeenCalledTimes(2);
  });
});

describe('the row shape', () => {
  it('a fixed set of columns, each clamped; detail is flat ids and numbers', () => {
    const r = reportRow('walk', { place: 'Mittens Place', device: 'iPad 7 (Charlie)', memoryGB: 1e9, rung: 99, tier: 'X'.repeat(40), thermal: 'lava' }, { a: 1, B: 2, 'c d': 3, e: 'Two Words', f: { g: 1 }, h: true });
    expect(Object.keys(r).sort()).toEqual(COLUMNS);
    expect(r).toMatchObject({ place: '', device: '', memory_gb: null, rung: null, tier: '', thermal: 'nominal', detail: { a: 1, h: true } });
  });
  it('cleanDetail stays under its size bound however much is offered', () => {
    const d = cleanDetail(Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`place:somewhere-long-${i}`, i])));
    expect(JSON.stringify(d).length).toBeLessThanOrEqual(560);
  });
});

describe('the sender (src/logsend.js)', () => {
  it('posts one row or a batch to the table, with the public key, asking for nothing back', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true }));
    expect(await postReport('perf_reports', [{ kind: 'walk' }, { kind: 'use' }], { url: 'https://abcd.supabase.co/', key: 'anon', nav: { onLine: true }, fetchFn })).toBe(true);
    const [url, init] = fetchFn.mock.calls[0];
    expect(url).toBe('https://abcd.supabase.co/rest/v1/perf_reports');
    expect(init).toMatchObject({ method: 'POST', keepalive: true, credentials: 'omit', headers: { apikey: 'anon', Authorization: 'Bearer anon', Prefer: 'return=minimal' } });
    expect(JSON.parse(init.body)).toHaveLength(2);
  });
  it('does nothing offline, without keys, or for any other table; never throws', async () => {
    const fetchFn = vi.fn(async () => ({ ok: true }));
    expect(await postReport('perf_reports', {}, { url: '', key: 'k', fetchFn })).toBe(false);
    expect(await postReport('perf_reports', {}, { url: 'u', key: 'k', nav: { onLine: false }, fetchFn })).toBe(false);
    expect(await postReport('saves', {}, { url: 'u', key: 'k', nav: { onLine: true }, fetchFn })).toBe(false);
    expect(fetchFn).not.toHaveBeenCalled();
    expect(await postReport('crash_reports', {}, { url: 'u', key: 'k', nav: { onLine: true }, fetchFn: async () => { throw new Error('x'); } })).toBe(false);
  });
  it('tags every product by its build mode', () => {
    expect(['production', 'development', 'ios', 'board', 'board-family', 'family', 'test'].map(productOf)).toEqual(['web', 'web', 'ios-app', 'board', 'board', 'family', 'web']);
    expect(PRODUCTS).toEqual(['web', 'ios-app', 'board', 'family', 'swift']);
    expect(reportBuild('abc1234+ · 2026-12-06')).toBe('abc1234+.2026-12-06');
    expect(reportBuild('a b')).toBe('');
  });
});

describe('the diagnostics tap', () => {
  it('keeps the last events until a tap is set, then hands them over with their times; crumbs and note kinds too', () => {
    let t = 100;
    const d = createDiagnostics({ clock: () => t });
    d.track('use', 'sheet:menu');
    t = 200;
    d.crumb('walk:woods');
    d.note('save', new Error('x'));
    const got = [];
    d.setTap((n, detail, at) => got.push([n, detail, at]));
    d.track('warn', 'audio-blocked');
    expect(got).toEqual([['use', 'sheet:menu', 100], ['crumb', 'walk:woods', 200], ['note', 'save', 200], ['warn', 'audio-blocked', 200]]);
  });
  it('a tap that throws is never a failure of the game', () => {
    const d = createDiagnostics();
    d.setTap(() => { throw new Error('x'); });
    expect(() => d.track('use', 'x')).not.toThrow();
    expect(() => d.crumb('walk:woods')).not.toThrow();
  });
});
