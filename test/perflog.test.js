import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { memoryStorage } from './helpers/storage.js';
import {
  createGapTally, cleanRow, addRow, loadRows, saveRows, summarize, summaryLines, toCsv, CSV_COLUMNS, PERF_KEY, PERF_CAPACITY, minuteStamp,
} from '../src/perflogcore.js';
import { startPerfLog } from '../src/perflog.js';
import { classify } from '../src/savekeys.js';
import { report, parseCsv } from '../scripts/perfreport.mjs';
import { neutralise } from './helpers/readsrc.js';

const walk = (o = {}) => ({ kind: 'walk', time: '2026-11-28T10:31Z', device: 'iPad7,11', build: 'abc', memoryGB: 2.9, place: 'river', rung: 3, tier: 'low', medianMs: 33.5, p95Ms: 50.5, slowShare: 0.2, frames: 900, thermal: 'nominal', lowPower: false, draws: 120, triangles: 40000, ...o });

describe('perf log core', () => {
  it('the tally gives median, p95 and slow share', () => {
    const t = createGapTally();
    for (let i = 0; i < 90; i++) t.add(16.7);
    for (let i = 0; i < 10; i++) t.add(80);
    expect(t.percentile(0.5)).toBeCloseTo(16.5, 0);
    expect(t.percentile(0.95)).toBeGreaterThan(75);
    expect(t.slowShare()).toBeCloseTo(0.1);
    t.reset();
    expect(t.count).toBe(0);
  });
  it('sanitises: drops unknown fields, names and long strings', () => {
    const r = cleanRow({ ...walk(), petName: 'Biscuit', code: 'ABCD-1234', place: 'Mittens the Brave!!', tier: 'x'.repeat(40), device: 'iPad 7 (Charlie)' });
    expect(r.petName).toBeUndefined();
    expect(r.code).toBeUndefined();
    expect(r.place).toBe('');
    expect(r.tier).toBe('');
    expect(r.device).toBe('');
    expect(cleanRow(null)).toBeNull();
    expect(cleanRow({ kind: 'other' })).toBeNull();
    expect(Object.keys(cleanRow(walk())).every((k) => CSV_COLUMNS.includes(k))).toBe(true);
  });
  it('the ring keeps the newest rows and saves under the kept key', () => {
    let rows = [];
    for (let i = 0; i < PERF_CAPACITY + 25; i++) rows = addRow(rows, walk({ frames: i }));
    expect(rows.length).toBe(PERF_CAPACITY);
    expect(rows.at(-1).frames).toBe(PERF_CAPACITY + 24);
    const st = memoryStorage();
    expect(saveRows(st, rows)).toBe(true);
    expect(loadRows(st).length).toBe(PERF_CAPACITY);
    expect(loadRows(memoryStorage({ [PERF_KEY]: 'not json' }))).toEqual([]);
  });
  it('is classified as kept', () => { expect(classify(PERF_KEY)).toBe('kept'); });
  it('summarises per place and writes CSV', () => {
    const rows = [walk(), walk({ medianMs: 16.7, p95Ms: 20.5, rung: 0, place: 'farm', slowShare: 0 })].map(cleanRow);
    const s = summarize(rows);
    expect(s.map((x) => x.place)).toEqual(['farm', 'river']);
    expect(s[1].lowShare).toBe(1);
    const csv = toCsv(rows);
    expect(csv.split('\n')[0]).toBe(CSV_COLUMNS.join(','));
    expect(csv).toContain('iPad7,11');
    const text = report(parseCsv(csv));
    expect(text).toContain('iPad7,11 (2.9 GB)');
    expect(text).toContain('river');
  });
  it('minuteStamp rounds to the minute', () => { expect(minuteStamp(Date.UTC(2026, 10, 28, 10, 31, 59))).toBe('2026-11-28T10:31Z'); });
});

describe('sampler', () => {
  it('writes a start row, then one walk row per window, and marks the first walk', () => {
    const st = memoryStorage();
    let t = 0;
    const log = startPerfLog({ storage: st, build: 'b1', now: () => 1e12 + t, device: () => ({ model: 'iPad7,11', memoryGB: 2.9, thermal: 'fair', lowPower: true }), rung: () => ({ rung: 3, tier: 'low' }), paint: () => 1.2, boot: () => 4000, isApp: true });
    log.seed();
    const session = { areaId: 'river', scene: {} };
    for (let i = 0; i < 1000; i++) { t += 33.4; log.frame(t, session); log.end(); }
    const rows = loadRows(st);
    expect(rows[0]).toMatchObject({ kind: 'start', device: 'iPad7,11', app: true, firstFrameS: 1.2, firstWalkS: 4 });
    const walks = rows.filter((r) => r.kind === 'walk');
    expect(walks.length).toBeGreaterThanOrEqual(1);
    expect(walks[0]).toMatchObject({ place: 'river', rung: 3, tier: 'low', thermal: 'fair', lowPower: true });
    expect(walks[0].medianMs).toBeGreaterThan(30);
  });
  it('times each frame on the main thread: the whole work (cpu) and the draw call inside it', () => {
    const st = memoryStorage();
    let t = 0;
    const log = startPerfLog({ storage: st, now: () => 1e12 + t });
    const session = { areaId: 'river', scene: {} };
    for (let i = 0; i < 1000; i++) {
      t += 48.5;
      log.frame(t, session);
      log.end(t + 21.2, t + 12.1); // 21.2 ms of work, the last 9.1 of it in the draw
    }
    const w = loadRows(st).find((r) => r.kind === 'walk');
    expect(w.medianMs).toBeGreaterThan(48);
    expect(w.cpuMs).toBe(21.5); // 1 ms bins, the bin's middle
    expect(w.cpuP95Ms).toBe(21.5);
    expect(w.drawMs).toBe(9.5);
    expect(summaryLines([w])[0]).toContain('cpu 21.5 ms (draw 9.5)');
    expect(toCsv([w]).split('\n')[0].split(',').join(',')).toContain('cpuMs,cpuP95Ms,drawMs');
  });
  it('a frame with no end() times (older callers, a frame that threw) leaves cpu empty, not zero', () => {
    const st = memoryStorage();
    let t = 0;
    const log = startPerfLog({ storage: st, now: () => 1e12 + t });
    for (let i = 0; i < 2500; i++) { t += 16.7; log.frame(t, { areaId: 'farm' }); log.end(); }
    const w = loadRows(st).find((r) => r.kind === 'walk');
    expect(w.cpuMs).toBeNull();
    expect(w.drawMs).toBeNull();
    expect(summaryLines([w])[0]).not.toContain('cpu');
  });
  // A renderer with just enough for the measured frame: info, render, shadowMap, and a context whose one-pixel
  // readPixels() takes `wait` ms on the injected clock.
  const fakeRenderer = (clk, wait, hud = false) => ({
    info: { autoReset: !hud, render: { calls: hud ? 77 : 0, triangles: hud ? 9000 : 0 }, reset() {} },
    render() {}, shadowMap: { render() {} },
    getContext: () => ({ RGBA: 1, UNSIGNED_BYTE: 2, readPixels() { clk.t += wait; } }),
  });
  it('waits for the graphics side once on the measured frame and logs how long it took', () => {
    const st = memoryStorage();
    const clk = { t: 0 };
    let t = 0;
    let finishes = 0;
    const r = fakeRenderer(clk, 31.2);
    const gl = r.getContext();
    r.getContext = () => ({ ...gl, readPixels() { finishes++; gl.readPixels(); } });
    const log = startPerfLog({ storage: st, renderer: r, now: () => 1e12 + t, clock: () => clk.t });
    for (let i = 0; i < 1000; i++) { t += 43.5; log.frame(t, { areaId: 'gorge', scene: {} }); log.end(t + 7.5, t + 3); }
    const walks = loadRows(st).filter((x) => x.kind === 'walk');
    expect(walks.length).toBeGreaterThanOrEqual(1);
    expect(walks[0].gpuWaitMs).toBe(31.2);
    expect(finishes).toBe(walks.length); // once per window, never every frame
    expect(summaryLines([walks[0]])[0]).toContain('graphics wait 31.2 ms');
    expect(toCsv([walks[0]]).split('\n')[0]).toContain('gpuWaitMs');
  });
  it('with the Performance readout on, the counts are read after the draw (the readout zeroes them at frame start)', () => {
    const st = memoryStorage();
    const clk = { t: 0 };
    let t = 0;
    const r = fakeRenderer(clk, 4.4, true);
    r.getPixelRatio = () => 0.5;
    const log = startPerfLog({ storage: st, renderer: r, now: () => 1e12 + t, clock: () => clk.t });
    for (let i = 0; i < 1000; i++) {
      t += 43.5;
      r.info.render.calls = 0; r.info.render.triangles = 0; // the readout's beginFrame, before perfLog.frame
      log.frame(t, { areaId: 'gorge', scene: {} });
      r.info.render.calls = 77; r.info.render.triangles = 9000; // the draw
      log.end(t + 7.5, t + 3);
    }
    const w = loadRows(st).find((x) => x.kind === 'walk');
    expect(w).toMatchObject({ draws: 77, triangles: 9000, gpuWaitMs: 4.4, pxRatio: 0.5 });
    expect(toCsv([w]).split('\n')[0].split(',').at(-1)).toBe('pxRatio');
  });
  it('no context (or one that throws) leaves the wait empty and still writes the row', () => {
    const st = memoryStorage();
    let t = 0;
    const r = fakeRenderer({ t: 0 }, 0);
    r.getContext = () => { throw new Error('lost'); };
    const log = startPerfLog({ storage: st, renderer: r, now: () => 1e12 + t });
    for (let i = 0; i < 1000; i++) { t += 43.5; log.frame(t, { areaId: 'gorge', scene: {} }); log.end(t + 7.5, t + 3); }
    const w = loadRows(st).find((x) => x.kind === 'walk');
    expect(w.gpuWaitMs).toBeNull();
    expect(summaryLines([w])[0]).not.toContain('graphics wait');
  });
  it('old rows without the new fields still load and summarise', () => {
    const s = summarize([cleanRow(walk())]);
    expect(s[0]).toMatchObject({ place: 'river', cpuMs: null, drawMs: null });
  });
  it('the row never holds anything outside the known fields', () => {
    const st = memoryStorage();
    const log = startPerfLog({ storage: st, now: () => 1e12 });
    let t = 0;
    for (let i = 0; i < 1000; i++) { t += 16.7; log.frame(t, { areaId: 'farm', petName: 'Biscuit' }); }
    for (const r of loadRows(st)) expect(Object.keys(r).every((k) => CSV_COLUMNS.includes(k) || k === 'launch')).toBe(true);
    expect(JSON.stringify(loadRows(st))).not.toContain('Biscuit');
  });
});

describe('budget report', () => {
  it('--budget mode finds the ceiling tier for draws and pixels', async () => {
    const { budgetReport } = await import('../scripts/perfreport.mjs');
    const fixtureText = readFileSync(new URL('./fixtures/perfreport-budget.json', import.meta.url), 'utf8');
    const rows = JSON.parse(fixtureText);
    const output = budgetReport(rows);
    expect(output).toContain('phone/low');
    expect(output).toContain('phone/high');
    expect(output).toContain('tablet/low');
    expect(output).toContain('By draws:');
    expect(output).toContain('By pixels:');
    expect(output).toContain('Ceiling by draws:');
    expect(output).toContain('not enough data');
  });
  it('--budget mode shows n for each bucket', async () => {
    const { budgetReport } = await import('../scripts/perfreport.mjs');
    const fixtureText = readFileSync(new URL('./fixtures/perfreport-budget.json', import.meta.url), 'utf8');
    const rows = JSON.parse(fixtureText);
    const output = budgetReport(rows);
    expect(output).toMatch(/n=\d+/);
  });
});

describe('wiring', () => {
  const read = (f) => neutralise(readFileSync(new URL(f, import.meta.url), 'utf8'));
  it('settings carries the Performance log rows and lazy-loads the sampler', () => {
    const hb = read('../src/ui/settingsmaker.js'); // the game-maker fold (Game settings > Advanced settings > For the game maker)
    for (const id of ['set-perf-show', 'set-perf-copy', 'set-perf-clear']) expect(hb).toContain(id);
    expect(hb).toContain("import('../perflog.js')");
    expect(hb).not.toMatch(/^import .*perflog/m);
    expect(read('../src/ui/homebase.js')).not.toContain('set-perf-show');
  });
  it('start-up files take the sampler only lazily and add no three.js symbols', () => {
    const main = read('../src/main.js');
    expect(read('../src/boot/devicelogs.js')).toContain("import('../perflog.js')"); // started from boot/devicelogs.js, moved out of init() (review F)
    expect(main).not.toContain("import('./perflog.js')");
    expect(main).not.toMatch(/^import .*perflog/m);
    expect(read('../src/boot/devicelogs.js')).not.toMatch(/^import .*perflog/m);
    for (const f of ['../src/perflog.js', '../src/perflogcore.js']) expect(read(f)).not.toMatch(/from 'three/);
  });
});
