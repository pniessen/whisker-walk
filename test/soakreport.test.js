import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, readFileSync, existsSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { adaptLanes, loadBoxes } from '../scripts/soak/box.mjs';
import { baselineKey,buildSummary, compareSummaries, judgePerf, mergeSummaries, renderMarkdown, runPerf, updateBaselines, writeReport } from '../scripts/soak/report.mjs';

const AMD = 'ANGLE (AMD, AMD Radeon Pro WX 4100 (radeonsi polaris11 ACO), OpenGL ES 3.2)';
const INTEL = 'ANGLE (Intel, Mesa Intel(R) UHD Graphics P630 (CFL GT2), OpenGL ES 3.2)';
const SWIFT = 'ANGLE (Google, Vulkan 1.3.0 (SwiftShader Device (Subzero)), SwiftShader driver)';

const lanesDell = [
  { lane: 'A', gpu: 'amd', angle: null, browser: 'chrome', share: 55 }, { lane: 'I', gpu: 'intel', angle: null, browser: 'chrome', share: 25 },
  { lane: 'C', gpu: 'software', angle: null, browser: 'chrome', share: 15 }, { lane: 'V', gpu: 'amd', angle: 'vulkan', browser: 'chrome', share: 5 },
];
const nightOf = (results, extra = {}) => ({ version: 2, night: '2026-11-28', box: 'P3630', build: 'abc1234def', lanes: lanesDell, laneMinutes: { A: 330, I: 150, C: 90, V: 30 }, selfTest: { done: true, ok: true, missed: [], results: [{ plant: 'throw', caught: true, detail: 'caught' }], skipped: [] }, results, skipped: [], degraded: {}, notes: [], ...extra });
const GL = (renderer, lane) => ({ lane, renderer, webgl2: true, software: /Swift/.test(renderer) });
const run = ({ id, lane, renderer, minutes = 60, place = 'reef', status = 'ok', warnings = [], attempt = 1, repro, code = 0, crash = null, harness = null, profile = 'desk', throttle = 1, p95 = null, replay = `node scripts/soak.mjs --seed ${id}` }) => ({
  result: { id, lane, attempt, code, run: `run-${id}-${attempt}`, minutes, ...(repro ? { repro } : {}) },
  run: { status, minutes, glInfo: GL(renderer, lane), args: { place, throttle }, profile, warnings, replay, harness },
  crash, harness,
  samples: p95 === null ? [] : [1, 2, 3].map((i) => ({ kind: 'light', place, rung: 5, frames: { latest: { wall: i * 30000, place, rung: 5, p95, n: 800 } } })),
});
const goodRuns = () => [
  run({ id: 'a1', lane: 'A', renderer: AMD, minutes: 130, p95: 14 }), run({ id: 'i1', lane: 'I', renderer: INTEL, minutes: 125, p95: 20 }),
  run({ id: 'c1', lane: 'C', renderer: SWIFT, minutes: 60, p95: 60 }),
];
const crash = (message, lane, line = 7) => ({ kind: 'walk-ended', entries: [{ kind: 'walk-ended', message: 'card' }, { kind: 'frame', message, source: 'reef-1.js', line }], place: 'reef', replay: 'node scripts/soak.mjs --seed 9' });

describe('soak report: verdicts', () => {
  it('is green with every required lane over 120 minutes and nothing found', () => {
    const s = buildSummary({ night: nightOf(goodRuns().map((r) => r.result)), runs: goodRuns() });
    expect(s.verdict).toBe('green');
    expect(s.minutes).toBe(315);
    expect(s.lanes.find((l) => l.lane === 'A')).toMatchObject({ minutes: 130, renderers: [AMD] });
    expect(s.browserMix).toEqual({ chrome: 315 });
    expect(s.selfTest.ok).toBe(true);
  });
  it('is incomplete when lane A or I ran under 120 minutes', () => {
    const runs = goodRuns(); runs[0].run.minutes = 100;
    const s = buildSummary({ night: nightOf(runs.map((r) => r.result)), runs });
    expect(s.verdict).toBe('incomplete');
    expect(s.reasons.join(' ')).toMatch(/lane A ran 100 min/);
  });
  it('is red for a fatal group, naming the lanes and whether only one lane saw it', () => {
    const runs = [...goodRuns(), run({ id: 'a2', lane: 'A', renderer: AMD, status: 'crash', crash: crash('boom 3', 'A') })];
    const s = buildSummary({ night: nightOf(runs.map((r) => r.result)), runs });
    expect(s.verdict).toBe('red');
    expect(s.fatal).toHaveLength(1);
    expect(s.fatal[0]).toMatchObject({ lanes: ['A'], onlyInOneLane: true, count: 1 });
    expect(s.lanes.find((l) => l.lane === 'A').onlyHere).toHaveLength(1);
    expect(s.replays[0].command).toContain('--seed 9');
    const both = [...runs, run({ id: 'i2', lane: 'I', renderer: INTEL, status: 'crash', crash: crash('boom 8', 'I') })];
    const s2 = buildSummary({ night: nightOf(both.map((r) => r.result)), runs: both });
    expect(s2.fatal).toHaveLength(1);
    expect(s2.fatal[0]).toMatchObject({ count: 2, onlyInOneLane: false });
  });
  it('notices a crash that came back on the same-seed repeat', () => {
    const runs = [...goodRuns(), run({ id: 'a2', lane: 'A', renderer: AMD, status: 'crash', crash: crash('boom', 'A'), code: 3, repro: '1/2' }), run({ id: 'a2', lane: 'A', renderer: AMD, status: 'crash', crash: crash('boom', 'A'), code: 3, attempt: 2, repro: '2/2' })];
    expect(buildSummary({ night: nightOf(runs.map((r) => r.result)), runs }).fatal[0].reproduced).toBe(true);
  });
  it('counts a gl problem that survived its retry, but not one the retry fixed, and never as a crash', () => {
    const h = { kind: 'gl-fallback', message: 'drew in software' };
    const fixed = [...goodRuns(), run({ id: 'a3', lane: 'A', renderer: SWIFT, status: 'harness', harness: h, code: 4 }), run({ id: 'a3', lane: 'A', renderer: AMD, attempt: 2 })];
    expect(buildSummary({ night: nightOf(fixed.map((r) => r.result)), runs: fixed }).verdict).toBe('green');
    const left = [...goodRuns(), run({ id: 'a3', lane: 'A', renderer: SWIFT, status: 'harness', harness: h, code: 4 }), run({ id: 'a3', lane: 'A', renderer: SWIFT, status: 'harness', harness: h, code: 4, attempt: 2 })];
    const s = buildSummary({ night: nightOf(left.map((r) => r.result)), runs: left });
    expect(s.verdict).toBe('incomplete');
    expect(s.fatal).toEqual([]);
    expect(s.lanes.find((l) => l.lane === 'A').fallbacks).toBe(2);
  });
  it('is red for a leak flag, a blind detector and a failed update, and only warn for a console-error group', () => {
    const leak = { kind: 'leak', message: 'js-heap grows', source: 'js-heap', line: 0, count: 1 };
    const leaky = [...goodRuns(), run({ id: 'x1', lane: 'A', renderer: AMD, warnings: [leak] })];
    expect(buildSummary({ night: nightOf(leaky.map((r) => r.result)), runs: leaky }).verdict).toBe('red');
    const blind = nightOf(goodRuns().map((r) => r.result), { selfTest: { done: true, ok: false, missed: ['hang'], results: [{ plant: 'hang', caught: false, detail: 'missed' }], skipped: [] }, abort: { kind: 'detector-blind', reason: 'x' } });
    const b = buildSummary({ night: blind, runs: [] });
    expect(b.verdict).toBe('red');
    expect(b.reasons[0]).toMatch(/detector blind/);
    const upd = buildSummary({ night: nightOf(goodRuns().map((r) => r.result), { updateFailed: { reason: 'npm ci failed', fallback: 'dist-prev' } }), runs: goodRuns() });
    expect(upd.verdict).toBe('red');
    expect(renderMarkdown(upd)).toMatch(/update failed/);
    const w = [...goodRuns(), run({ id: 'w1', lane: 'I', renderer: INTEL, warnings: [{ kind: 'console-error', message: 'oops 5', source: 'a.js', line: 3, count: 1 }] })];
    const s = buildSummary({ night: nightOf(w.map((r) => r.result)), runs: w });
    expect(s.verdict).toBe('warn');
    expect(s.warn).toHaveLength(1);
  });
  it('needs R and W on a Mac box', () => {
    const mac = { night: '2026-11-28', box: 'MAC', kind: 'mac', build: 'b', lanes: [{ lane: 'R', gpu: 'mac', browser: 'chrome' }, { lane: 'W', gpu: 'mac', browser: 'safari' }], results: [], selfTest: { done: true, ok: true, results: [] } };
    const runs = [run({ id: 'r1', lane: 'R', renderer: 'Intel Iris Plus', minutes: 130 }), run({ id: 'w1', lane: 'W', renderer: 'Apple GPU', minutes: 90 })];
    const s = buildSummary({ night: { ...mac, results: runs.map((r) => r.result) }, runs });
    expect(s.verdict).toBe('incomplete');
    expect(s.browserMix).toEqual({ chrome: 130, safari: 90 });
  });
});

describe('soak report: perf and baselines', () => {
  const e = (p95s, extra = {}) => ({ box: 'P3630', lane: 'A', gpu: 'amd', renderer: AMD, place: 'reef', rung: 5, throttle: 1, profile: 'desk', runsP95: p95s, ...extra });
  const key = baselineKey(e([]));
  const base = (hist) => ({ entries: { [key]: { renderer: AMD, history: hist } } });
  it('builds the baseline key from box, lane, renderer, place, rung, throttle, profile', () => {
    expect(key).toBe(`P3630|A|${AMD}|reef|5|1|desk`);
    expect(baselineKey({ box: 'M', lane: 'R', renderer: 'x', place: 'moon', rung: null, throttle: 4, profile: 'ipad7' })).toBe('M|R|x|moon|auto|4|ipad7');
  });
  it('takes p95 per place and rung from the frame windows, once per window', () => {
    const s = [{ frames: { latest: { wall: 1, place: 'reef', rung: 5, p95: 12, n: 500 } } }, { frames: { latest: { wall: 1, place: 'reef', rung: 5, p95: 12, n: 500 } } }, { frames: { latest: { wall: 2, place: 'reef', rung: 5, p95: 16, n: 500 } } }, { frames: { latest: { wall: 3, place: 'moon', rung: 7, p95: 30, n: 20 } } }];
    expect(runPerf(s)).toEqual([{ place: 'reef', rung: 5, p95: 14, windows: 2 }]);
  });
  it('flags a hardware regression beyond 1.25x or 4 ms over the median of the last 3 green nights, in 2 of 3 runs', () => {
    const b = base([10, 10, 12]); // median 10
    expect(judgePerf([e([12, 12, 12])], b)[0].status).toBe('ok'); // 1.2x and +2 ms
    expect(judgePerf([e([13, 13, 13])], b)[0].status).toBe('regression'); // 1.3x
    expect(judgePerf([e([13, 9, 9])], b)[0].status).toBe('ok'); // one run of three
    expect(judgePerf([e([13, 13, 9])], b)[0].status).toBe('regression'); // two of three
    const big = base([40, 40, 40]);
    expect(judgePerf([e([45, 45, 45])], big)[0].status).toBe('regression'); // 1.125x but +5 ms
    expect(judgePerf([e([43, 43, 43])], big)[0].status).toBe('ok');
  });
  it('judges the software lane at 1.5x only', () => {
    const sw = { renderer: SWIFT, gpu: 'software', lane: 'C' };
    const k = baselineKey(e([], sw));
    const b = { entries: { [k]: { renderer: SWIFT, history: [50, 50, 50] } } };
    expect(judgePerf([e([70, 70, 70], sw)], b)[0].status).toBe('ok');
    expect(judgePerf([e([80, 80, 80], sw)], b)[0].status).toBe('regression');
  });
  it('resets a baseline when the renderer string changes instead of judging against the old GPU', () => {
    const other = { entries: { [baselineKey(e([], { renderer: 'ANGLE (AMD, older driver)' }))]: { renderer: 'ANGLE (AMD, older driver)', history: [10, 10, 10] } } };
    const j = judgePerf([e([30, 30, 30])], other)[0];
    expect(j.status).toBe('baseline-reset');
    expect(j.resetFrom).toBe('ANGLE (AMD, older driver)');
    expect(judgePerf([e([30])], { entries: {} })[0].status).toBe('new');
  });
  it('keeps the last 3 green values per series', () => {
    let b = { entries: {} };
    for (const v of [10, 11, 12, 13]) b = updateBaselines(b, [{ key, renderer: AMD, p95: v }]);
    expect(b.entries[key].history).toEqual([11, 12, 13]);
  });
  it('turns a perf regression into a red verdict from samples', () => {
    const runs = goodRuns();
    const k = baselineKey({ box: 'P3630', lane: 'A', renderer: AMD, place: 'reef', rung: 5, throttle: 1, profile: 'desk' });
    const s = buildSummary({ night: nightOf(runs.map((r) => r.result)), runs, baselines: { entries: { [k]: { renderer: AMD, history: [8, 8, 8] } } } });
    expect(s.perf.find((p) => p.key === k)).toMatchObject({ status: 'regression', baseline: 8, p95: 14 });
    expect(s.verdict).toBe('red');
  });
});

describe('soak report: compare and merge', () => {
  const sum = (extra = {}) => ({ night: 'n', box: 'P3630', build: 'b', verdict: 'green', lanes: [{ lane: 'A', renderers: [AMD] }], fatal: [], warn: [], leaks: [], perf: [], ...extra });
  it('lists groups as new, fixed or still present, and perf deltas', () => {
    const older = sum({ fatal: [{ signature: 'x' }, { signature: 'y' }], warn: [{ signature: 'w' }], perf: [{ key: 'k', p95: 10 }] });
    const newer = sum({ night: 'n2', fatal: [{ signature: 'y' }, { signature: 'z' }], warn: [], leaks: [{ metric: 'js-heap', place: 'reef' }], perf: [{ key: 'k', p95: 12.5 }, { key: 'k2', p95: 5 }] });
    const c = compareSummaries(older, newer);
    expect(c.groups.fatal).toEqual({ new: ['z'], fixed: ['x'], still: ['y'] });
    expect(c.groups.warn.fixed).toEqual(['w']);
    expect(c.groups.leak.new).toEqual(['leak js-heap reef']);
    expect(c.perf).toEqual([{ key: 'k', older: 10, newer: 12.5, delta: 2.5, ratio: 1.25 }]);
  });
  it('says baseline reset when a lane renderer changes', () => {
    const c = compareSummaries(sum(), sum({ lanes: [{ lane: 'A', renderers: ['ANGLE (AMD, new Mesa)'] }] }));
    expect(c.baselineReset).toEqual([{ box: 'P3630', lane: 'A', from: [AMD], to: ['ANGLE (AMD, new Mesa)'] }]);
    expect(renderMarkdown({ ...buildSummary({ night: nightOf([]), runs: [] }) }, c)).toMatch(/baseline reset: P3630 lane A/);
  });
  it('merges both boxes into one report: totals, worst verdict, groups counted across boxes', () => {
    const dell = buildSummary({ night: nightOf([]), runs: [...goodRuns(), run({ id: 'a2', lane: 'A', renderer: AMD, status: 'crash', crash: crash('boom', 'A') })].map((r, i, all) => (i === all.length - 1 ? r : r)) });
    const macNight = { night: '2026-11-28', box: 'MAC', kind: 'mac', build: 'abc1234def', lanes: [{ lane: 'R', gpu: 'mac', browser: 'chrome' }, { lane: 'W', gpu: 'mac', browser: 'safari' }], selfTest: { done: true, ok: true, results: [] } };
    const mruns = [run({ id: 'r1', lane: 'R', renderer: 'Intel Iris Plus', minutes: 130 }), run({ id: 'w1', lane: 'W', renderer: 'Apple GPU', minutes: 125, status: 'crash', crash: crash('boom', 'W') })];
    const mac = buildSummary({ night: { ...macNight, results: mruns.map((r) => r.result) }, runs: mruns });
    const m = mergeSummaries([dell, mac]);
    expect(m.box).toBe('P3630 + MAC');
    expect(m.runs).toBe(dell.runs + mac.runs);
    expect(m.verdict).toBe('red');
    expect(m.browserMix.safari).toBe(125);
    expect(m.lanes.map((l) => `${l.box}:${l.lane}`)).toContain('MAC:W');
    expect(m.fatal).toHaveLength(2); // browser is part of the key: Chrome and Safari are different groups
    const md = renderMarkdown(m);
    expect(md).toMatch(/Verdict: RED/);
    expect(md).toMatch(/MAC W/);
    const other = mergeSummaries([dell, { ...mac, build: 'zzz' }]);
    expect(other.reasons.join(' ')).toMatch(/different builds/);
  });
  it('merges one failure seen on both boxes in the same engine into a single group', () => {
    const mk = (box) => ({ ...sum({ box, verdict: 'red' }), fatal: [{ signature: 's', kind: 'walk-ended', count: 1, places: { reef: 1 }, lanes: ['A'], replay: 'r' }] });
    const m = mergeSummaries([mk('P3630'), mk('MAC')]);
    expect(m.fatal).toEqual([expect.objectContaining({ count: 2, boxes: ['P3630', 'MAC'], places: { reef: 2 } })]);
  });
});

describe('soak report: writing a night to disk', () => {
  it('reads night.json and the run folders, writes report.md and summary.json, and updates baselines after a green night', async () => {
    const out = mkdtempSync(join(tmpdir(), 'soakrep-'));
    const runs = goodRuns();
    for (const r of runs) {
      const dir = join(out, r.result.run); mkdirSync(dir);
      writeFileSync(join(dir, 'run.json'), JSON.stringify(r.run));
      writeFileSync(join(dir, 'samples.ndjson'), `${r.samples.map((s) => JSON.stringify(s)).join('\n')}\n`);
    }
    mkdirSync(join(out, '2026-11-28'));
    writeFileSync(join(out, '2026-11-28', 'night.json'), JSON.stringify(nightOf(runs.map((r) => r.result))));
    const s = await writeReport({ out, key: '2026-11-28', powerFile: join(out, 'power-restored.txt') });
    expect(s.verdict).toBe('green');
    expect(existsSync(join(out, '2026-11-28', 'report.md'))).toBe(true);
    expect(JSON.parse(readFileSync(join(out, '2026-11-28', 'summary.json'), 'utf8'))).toMatchObject({ box: 'P3630', build: 'abc1234def', runs: 3 });
    const bl = JSON.parse(readFileSync(join(out, 'baselines.json'), 'utf8'));
    expect(Object.keys(bl.entries).length).toBeGreaterThan(0);
    expect(readFileSync(join(out, '2026-11-28', 'report.md'), 'utf8')).toMatch(/restore not confirmed/);
    rmSync(out, { recursive: true });
  });
});

describe('soak report: planted notes and the Safari reason', () => {
  const quota = { kind: 'diag-note', message: "QuotaExceededError: Failed to execute 'setItem' on 'Storage'", count: 3 };
  it('counts storage-full notes of a run that injected F7 as planted, not as warnings', () => {
    const runs = goodRuns();
    runs[1].run.faultsInjected = ['F7']; runs[1].run.warnings = [quota];
    const s = buildSummary({ night: nightOf(runs.map((r) => r.result)), runs });
    expect(s.warn.length).toBe(0);
    expect(s.verdict).toBe('green');
    expect(s.planted).toEqual([expect.objectContaining({ fault: 'F7', count: 3 })]);
    expect(renderMarkdown(s)).toContain('Planted by the fault injector');
  });
  it('still lists the same note as a warning when no F7 was injected (a real storage problem)', () => {
    const runs = goodRuns(); runs[1].run.warnings = [quota];
    const s = buildSummary({ night: nightOf(runs.map((r) => r.result)), runs });
    expect(s.warn.length).toBe(1);
    expect(s.planted).toEqual([]);
  });
  it('names the fix when the Safari lane is skipped because automation is off', () => {
    const night = nightOf(goodRuns().map((r) => r.result), { skipped: [{ id: 'S01', lane: 'S', reason: 'Safari is not enabled for automation. ask the owner to run: safaridriver --enable' }] });
    const s = buildSummary({ night, runs: goodRuns() });
    expect(s.reasons.join('\n')).toContain('safaridriver --enable');
  });
});

// The night.json fields as soak-night.mjs fills them, from the real boxes.json and the real adaptLanes.
describe('soak report: each box is asked only for the lanes it was given', () => {
  const boxes = loadBoxes();
  const RENDERER = { A: AMD, V: AMD, I: INTEL, C: SWIFT, R: 'Intel Iris Plus', W: 'Apple GPU' };
  const judge = (name, state, minutes, extra = {}) => {
    const { lanes, notes, lost } = adaptLanes(boxes[name], state);
    const runs = Object.entries(minutes).map(([lane, m]) => run({ id: `${lane}1`, lane, renderer: RENDERER[lane], minutes: m }));
    return buildSummary({ night: nightOf(runs.map((r) => r.result), { box: name, lanes, notes, lostLanes: lost, ...extra }), runs });
  };

  it('is green for a gigabyte night, which has lanes I and C only', () => {
    const s = judge('pniessen-gigabyte', { renderD129: false }, { I: 340, C: 230 });
    expect(s.reasons).toEqual([]);
    expect(s.verdict).toBe('green');
  });
  it('is green for a Mac night without Safari, which is lane R only', () => {
    const s = judge('Peters-MacBook-Pro-754', { safari: false }, { R: 580 });
    expect(s.reasons).toEqual([]);
    expect(s.verdict).toBe('green');
  });
  it('is still incomplete when a given lane ran too little', () => {
    expect(judge('pniessen-gigabyte', {}, { I: 90, C: 230 }).reasons).toEqual(['lane I ran 90 min, needs 120']);
    expect(judge('Peters-MacBook-Pro-754', { safari: true }, { R: 400, W: 20 }).reasons).toEqual(['lane W ran 20 min, needs 120']);
  });
  it.each([
    ['P3630', { displayAsleep: true }, { C: 580 }, ['A', 'I'], 'the display was asleep'],
    ['P3630', { wayland: false }, { C: 580 }, ['A', 'I'], 'no Wayland session'],
    ['P3630', { renderD128: false, renderD129: false }, { C: 580 }, ['A', 'I'], 'no render node was readable'],
    ['P3630', { renderD128: false }, { A: 460, C: 90, V: 30 }, ['I'], 'renderD128 was missing'],
    ['P3630', { renderD129: false }, { I: 500, C: 90 }, ['A'], 'renderD129 was missing'],
    ['pniessen-gigabyte', { displayAsleep: true }, { C: 580 }, ['I'], 'the display was asleep'],
    ['pniessen-gigabyte', { renderD128: false, renderD129: false }, { C: 580 }, ['I'], 'no render node was readable'],
    ['pniessen-gigabyte', { renderD128: false }, { C: 580 }, ['I'], 'renderD128 was missing'],
  ])('is not green when %s lost a hardware lane (%o)', (name, state, minutes, gone, why) => {
    const s = judge(name, state, minutes);
    expect(s.verdict).toBe('incomplete');
    expect(s.reasons).toEqual(gone.map((id) => `lane ${id} ran 0 min, needs 120 (taken from this night: ${why})`));
  });
  it('is not green on lane C alone even when night.json does not say what was lost', () => {
    const s = judge('P3630', { displayAsleep: true }, { C: 580 }, { lostLanes: undefined });
    expect(s.verdict).toBe('incomplete');
    expect(s.reasons).toEqual(['no hardware lane was given for this night']);
  });
  it('keeps the fixed list for an old night.json with no lanes', () => {
    const dell = [run({ id: 'i1', lane: 'I', renderer: INTEL, minutes: 340 })];
    expect(buildSummary({ night: nightOf(dell.map((r) => r.result), { lanes: undefined }), runs: dell }).reasons).toEqual(['lane A ran 0 min, needs 120']);
    const mac = [run({ id: 'r1', lane: 'R', renderer: 'Intel Iris Plus', minutes: 340 })];
    expect(buildSummary({ night: nightOf(mac.map((r) => r.result), { box: 'MAC', kind: 'mac', lanes: undefined }), runs: mac }).reasons).toEqual(['lane W ran 0 min, needs 120']);
  });
});
