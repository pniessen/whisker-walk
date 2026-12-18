#!/usr/bin/env node
// The morning report (soak plan section 4, gpu rev 2). Writes soak-out/<night>/report.md and summary.json from
// soak-night's night.json plus the run folders it names.
//   node scripts/soak/report.mjs [--out soak-out] [--night YYYY-MM-DD] [--compare older/summary.json]
//        [--baselines soak-out/baselines.json] [--no-update]
//   node scripts/soak/report.mjs --merge dell/summary.json mac/summary.json [--dir soak-reports/<date>] [--compare older.json]
// Pure functions are exported (test/soakreport.test.js); the CLI is at the bottom.
import { existsSync, mkdirSync, readFileSync, statSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { join, resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
import { crashSignature, groupCrashes } from './groups.mjs';
import { TRANSIENT_HARNESS_KINDS, WRONG_LANE_KINDS, normalizeKind } from './classify.mjs';
import { nightKey } from './hygiene.mjs';

// The lanes that must run MIN_LANE_MINUTES, per kind of box. A night is only asked for the ones it was given
// (night.lanes, after adaptLanes) or lost to a fault (night.lostLanes); see requiredLanes.
export const REQUIRED_LANES = Object.freeze({ dell: ['A', 'I'], mac: ['R', 'W'] });
export const MIN_LANE_MINUTES = 120;
export const PERF_RATIO = 1.25;
export const PERF_MS = 4;
export const PERF_RATIO_SOFTWARE = 1.5;
export const BASELINE_NIGHTS = 3;
// Notes the soak's own fault injector causes: F7 fills localStorage until a write throws, so the game logs
// QuotaExceededError. In a run that injected F7 these are the plant's doing, not a storage problem in the game.
export function plantedFault(w, run) {
  const injected = run?.faultsInjected ?? [];
  if (injected.includes('F7') && /QuotaExceededError/.test(w?.message ?? '')) return 'F7';
  return null;
}
const SAFARI_OFF = /not enabled for automation|safaridriver --enable/i;
export const SAFARI_REASON = 'the Safari lane was skipped because Safari automation is off; fix: run `safaridriver --enable` (needs the owner\'s password)';

const SEVERITY = { green: 0, warn: 1, incomplete: 2, red: 3 };
const worst = (a, b) => (SEVERITY[b] > SEVERITY[a] ? b : a);
const round = (v, d = 2) => Math.round(v * 10 ** d) / 10 ** d;
const readJson = (f) => { try { return JSON.parse(readFileSync(f, 'utf8')); } catch { return null; } };
export const median = (xs) => { if (!xs.length) return null; const s = xs.slice().sort((a, b) => a - b); const m = s.length >> 1; return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2; };

// ---- perf --------------------------------------------------------------------------------------------------
export const baselineKey = ({ box, lane, renderer, place, rung, throttle, profile }) => [box, lane, renderer ?? '?', place ?? '?', rung ?? 'auto', throttle ?? 1, profile ?? 'desk'].join('|');
const keyWithoutRenderer = (k) => { const p = k.split('|'); p.splice(2, 1); return p.join('|'); };

// p95 per (place, rung) for one run, from the 30 s frame windows in its samples (median of the windows' p95s).
export function runPerf(samples, minFrames = 100) {
  const seen = new Set();
  const by = new Map();
  for (const s of samples ?? []) {
    const w = s.frames?.latest;
    if (!w || !(w.p95 > 0) || !(w.n >= minFrames)) continue;
    const id = `${w.wall}|${w.place}|${w.rung}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const k = `${w.place ?? s.place ?? '?'}|${w.rung ?? s.rung ?? 'auto'}`;
    (by.get(k) ?? by.set(k, []).get(k)).push(w.p95);
  }
  return [...by].map(([k, v]) => { const [place, rung] = k.split('|'); return { place, rung: rung === 'null' || rung === 'auto' ? null : Number(rung), p95: median(v), windows: v.length }; });
}

// perf entries: [{ key, box, lane, gpu, renderer, place, rung, throttle, profile, runsP95: [..] }] -> judged against baselines.
// baselines: { entries: { key: { history: [p95...] } } }
export function judgePerf(entries, baselines, { software = (e) => e.gpu === 'software' } = {}) {
  const have = baselines?.entries ?? {};
  return entries.map((e) => {
    const key = baselineKey(e);
    const p95 = median(e.runsP95);
    const hist = have[key]?.history ?? [];
    const out = { key, box: e.box, lane: e.lane, gpu: e.gpu, renderer: e.renderer, place: e.place, rung: e.rung, throttle: e.throttle, profile: e.profile, p95: round(p95), runs: e.runsP95.length, baseline: null, ratio: null, delta: null, status: 'new', judged: !software(e) ? 'hardware' : 'software' };
    if (!hist.length) {
      const other = Object.keys(have).find((k) => keyWithoutRenderer(k) === keyWithoutRenderer(key) && k !== key);
      if (other) { out.status = 'baseline-reset'; out.resetFrom = have[other].renderer ?? other.split('|')[2]; }
      return out;
    }
    const base = median(hist);
    out.baseline = round(base);
    out.ratio = round(p95 / base, 3);
    out.delta = round(p95 - base);
    const limit = software(e) ? PERF_RATIO_SOFTWARE : PERF_RATIO;
    const over = (v) => (software(e) ? v > base * limit : v > base * limit || v - base > PERF_MS);
    const n = e.runsP95.length;
    const need = n >= 3 ? 2 : n; // at least 2 of 3 runs
    const bad = e.runsP95.filter(over).length >= need && n > 0;
    out.status = bad ? 'regression' : 'ok';
    return out;
  });
}

// Add this night's p95s to the baselines (keep the last 3). Call only after a green night.
export function updateBaselines(baselines, perf) {
  const entries = { ...(baselines?.entries ?? {}) };
  for (const p of perf) {
    if (!(p.p95 > 0)) continue;
    const cur = entries[p.key] ?? { history: [], renderer: p.renderer };
    entries[p.key] = { renderer: p.renderer, history: [...cur.history, p.p95].slice(-BASELINE_NIGHTS) };
  }
  return { version: 1, entries };
}

// An old night.json with no lanes is asked for the whole list. Lanes C and V are never required (their shares are small).
function requiredLanes(night, kind) {
  const all = REQUIRED_LANES[kind] ?? [];
  const lost = new Map((night.lostLanes ?? []).map((l) => [l.lane, l.why]));
  if (!Array.isArray(night.lanes)) return { ids: all, lost };
  const given = new Set(night.lanes.map((l) => l.lane));
  return { ids: all.filter((id) => given.has(id) || lost.has(id)), lost };
}

// ---- the summary -------------------------------------------------------------------------------------------
// night: night.json; runs: [{ result, run (run.json), crash (crash.json|null), harness (harness.json|null), samples: [] }]
export function buildSummary({ night, runs, baselines = null, power = null }) {
  const lanesMeta = new Map((night.lanes ?? []).map((l) => [l.lane, l]));
  const kind = night.kind ?? (night.box === 'P3630' ? 'dell' : (night.lanes ?? []).some((l) => l.gpu === 'mac') ? 'mac' : 'dell');
  const laneOf = (r) => r.result.lane;
  const browserOf = (r) => lanesMeta.get(laneOf(r))?.browser ?? 'chrome';
  const reasons = [];

  // lanes table
  const lanes = new Map();
  const laneRow = (id) => {
    if (!lanes.has(id)) { const m = lanesMeta.get(id) ?? {}; lanes.set(id, { lane: id, gpu: m.gpu ?? (id === 'C' ? 'software' : '?'), angle: m.angle ?? null, browser: m.browser ?? 'chrome', plannedMinutes: round(night.laneMinutes?.[id] ?? 0, 1), minutes: 0, runs: 0, renderers: [], fallbacks: 0, crashes: 0, onlyHere: [] }); }
    return lanes.get(id);
  };
  for (const l of night.lanes ?? []) laneRow(l.lane);
  const browserMix = {};
  let minutes = 0;
  const crashes = []; const warned = []; const plantedCount = new Map(); const leaks = []; const harness = []; const perfEntries = new Map();
  for (const r of runs) {
    const row = laneRow(laneOf(r));
    const m = r.run?.minutes ?? r.result.minutes ?? 0;
    row.runs += 1;
    if (r.run?.status !== 'harness' || !WRONG_LANE_KINDS.includes(r.harness?.kind ?? r.run?.harness?.kind)) row.minutes = round(row.minutes + m, 1);
    minutes += m;
    const b = browserOf(r);
    browserMix[b] = round((browserMix[b] ?? 0) + m, 1);
    const renderer = r.run?.glInfo?.renderer ?? null;
    if (renderer && !row.renderers.includes(renderer)) row.renderers.push(renderer);
    if (r.run?.status === 'harness' || r.harness) {
      row.fallbacks += 1;
      const h = r.harness ?? r.run?.harness ?? {};
      harness.push({ lane: laneOf(r), job: r.result.id, attempt: r.result.attempt, kind: h.kind ?? 'harness', message: h.message ?? '', final: r.result.attempt >= 2 || !TRANSIENT_HARNESS_KINDS.includes(h.kind), minutes: round(m, 1), run: r.result.run });
    }
    const name = r.result.run;
    if (r.crash) {
      row.crashes += 1;
      crashes.push({ ...r.crash, runName: name, lane: laneOf(r), place: r.crash.place ?? r.run?.args?.place ?? '?', replay: r.crash.replay ?? r.run?.replay, signature: `${crashSignature(r.crash)} | ${browserOf(r)}`, repro: r.result.repro ?? null, job: r.result.id });
    }
    for (const w of r.run?.warnings ?? []) {
      const planted = plantedFault(w, r.run);
      if (planted) plantedCount.set(`${planted} | ${(w.message ?? '').replace(/\d+/g, 'N').slice(0, 90)}`, (plantedCount.get(`${planted} | ${(w.message ?? '').replace(/\d+/g, 'N').slice(0, 90)}`) ?? 0) + (w.count ?? 1));
      else if (w.kind === 'leak') leaks.push({ lane: laneOf(r), place: r.run?.args?.place ?? '?', metric: w.source, message: w.message, run: name, replay: r.run?.replay });
      else warned.push({ kind: normalizeKind(w.kind), entries: [w], runName: name, place: r.run?.args?.place ?? '?', replay: r.run?.replay, message: w.message, lane: laneOf(r), signature: `${normalizeKind(w.kind)} | ${(w.message ?? '').replace(/\d+/g, 'N').slice(0, 140)} | ${w.source ?? ''}:${w.line ?? 0} | ${browserOf(r)}` });
    }
    // perf: hardware and software lanes both collected; judged differently
    for (const p of runPerf(r.samples)) {
      const e = { box: night.box, lane: laneOf(r), gpu: row.gpu, renderer: renderer ?? '?', place: p.place, rung: p.rung, throttle: r.run?.args?.throttle ?? 1, profile: r.run?.profile ?? 'desk' };
      const k = baselineKey(e);
      const cur = perfEntries.get(k) ?? { ...e, runsP95: [] };
      cur.runsP95.push(p.p95);
      perfEntries.set(k, cur);
    }
  }

  // fatal groups: lanes seen, "only in one lane" flag, and whether the same-seed repeat crashed the same way
  const fatal = groupCrashes(crashes).map((g) => {
    const mine = crashes.filter((c) => c.signature === g.signature);
    const laneSet = [...new Set(mine.map((c) => c.lane))];
    const byJob = new Map();
    for (const c of mine) (byJob.get(c.job) ?? byJob.set(c.job, []).get(c.job)).push(c);
    return { ...g, kind: g.kind, lanes: laneSet, onlyInOneLane: laneSet.length === 1 && lanes.size > 1, reproduced: [...byJob.values()].some((v) => v.length > 1), replay: mine[0]?.replay ?? g.replay, runs: mine.map((c) => c.runName) };
  });
  for (const g of fatal) for (const id of g.lanes) if (g.onlyInOneLane) laneRow(id).onlyHere.push(g.signature);
  const warn = groupCrashes(warned).map((g) => { const mine = warned.filter((w) => w.signature === g.signature); return { ...g, lanes: [...new Set(mine.map((w) => w.lane))] }; });

  const planted = [...plantedCount].map(([k, count]) => ({ fault: k.split(' | ')[0], message: k.split(' | ').slice(1).join(' | '), count }));
  if ([...(night.skipped ?? []), ...harness].some((k) => SAFARI_OFF.test(k.reason ?? k.message ?? ''))) reasons.push(SAFARI_REASON);

  const perf = judgePerf([...perfEntries.values()], baselines);
  const selfTest = night.selfTest ? { ok: !!night.selfTest.ok, missed: night.selfTest.missed ?? [], results: (night.selfTest.results ?? []).map((r) => ({ plant: r.plant, caught: r.caught, detail: r.detail })), skipped: night.selfTest.skipped ?? [] } : { ok: null, missed: [], results: [], skipped: [] };

  // verdict
  let verdict = 'green';
  if (night.abort?.kind === 'detector-blind' || selfTest.ok === false) { verdict = 'red'; reasons.push(`detector blind: missed ${selfTest.missed.join(', ') || 'planted faults'}`); }
  if (night.abort && night.abort.kind !== 'detector-blind') { verdict = worst(verdict, 'incomplete'); reasons.push(`night aborted: ${night.abort.reason}`); }
  if (night.updateFailed) { verdict = 'red'; reasons.push(`update failed (${night.updateFailed.reason}); the night played ${night.updateFailed.fallback}, not the latest main`); }
  if (fatal.length) { verdict = 'red'; reasons.push(`${fatal.length} fatal group(s)`); }
  if (leaks.length) { verdict = 'red'; reasons.push(`${leaks.length} leak flag(s)`); }
  const regress = perf.filter((p) => p.status === 'regression');
  if (regress.length) { verdict = 'red'; reasons.push(`${regress.length} perf regression(s)`); }
  const left = harness.filter((h) => h.final && /gl-fallback|gl-wrong-gpu|gl-renderer|display-asleep/.test(h.kind));
  if (left.length) { verdict = worst(verdict, 'incomplete'); reasons.push(`${left.length} gl-fallback / gl-wrong-gpu / gl-renderer-* / display-asleep left after retry`); }
  const required = requiredLanes(night, kind);
  if (!required.ids.length) { verdict = worst(verdict, 'incomplete'); reasons.push('no hardware lane was given for this night'); }
  for (const id of required.ids) {
    const row = lanes.get(id);
    const have = row?.minutes ?? 0;
    if (have < MIN_LANE_MINUTES) { verdict = worst(verdict, 'incomplete'); reasons.push(`lane ${id} ran ${round(have, 0)} min, needs ${MIN_LANE_MINUTES}${required.lost.has(id) ? ` (taken from this night: ${required.lost.get(id)})` : ''}`); }
  }
  if (night.degraded && Object.keys(night.degraded).length) { verdict = worst(verdict, 'incomplete'); reasons.push(`lane(s) ${Object.keys(night.degraded).join(', ')} lost their GPU and moved to software`); }
  if (verdict === 'green' && warn.length) verdict = 'warn';

  const replays = [...fatal.map((g) => ({ signature: g.signature, command: g.replay, reproduced: g.reproduced })), ...leaks.map((l) => ({ signature: `leak ${l.metric}`, command: l.replay, reproduced: false }))].filter((r) => r.command);
  return {
    version: 1, night: night.night, build: night.build ?? 'unknown', box: night.box, kind, updateFailed: night.updateFailed ?? null, notes: night.notes ?? [],
    lanes: [...lanes.values()], browserMix, minutes: round(minutes, 1), runs: runs.length, selfTest, fatal, warn, planted, leaks, perf, harness,
    skipped: night.skipped ?? [], degraded: night.degraded ?? {}, abort: night.abort ?? null, power,
    verdict, reasons, replays, baselines: baselines?.entries ? Object.fromEntries(perf.map((p) => [p.key, baselines.entries[p.key]?.history ?? []])) : {},
  };
}

// ---- compare and merge -------------------------------------------------------------------------------------
const groupKeys = (s) => ({
  fatal: new Map((s.fatal ?? []).map((g) => [g.signature, g])),
  warn: new Map((s.warn ?? []).map((g) => [g.signature, g])),
  leak: new Map((s.leaks ?? []).map((l) => [`leak ${l.metric} ${l.place}`, l])),
});

export function compareSummaries(older, newer) {
  const a = groupKeys(older); const b = groupKeys(newer);
  const out = { older: { night: older.night, build: older.build, verdict: older.verdict }, newer: { night: newer.night, build: newer.build, verdict: newer.verdict }, groups: { fatal: {}, warn: {}, leak: {} }, perf: [], baselineReset: [] };
  for (const cat of ['fatal', 'warn', 'leak']) {
    out.groups[cat] = {
      new: [...b[cat].keys()].filter((k) => !a[cat].has(k)),
      fixed: [...a[cat].keys()].filter((k) => !b[cat].has(k)),
      still: [...b[cat].keys()].filter((k) => a[cat].has(k)),
    };
  }
  const old = new Map((older.perf ?? []).map((p) => [p.key, p]));
  const oldLane = new Map();
  for (const l of older.lanes ?? []) oldLane.set(`${older.box}|${l.lane}`, l.renderers ?? []);
  for (const p of newer.perf ?? []) {
    const o = old.get(p.key);
    if (o) out.perf.push({ key: p.key, older: o.p95, newer: p.p95, delta: round(p.p95 - o.p95), ratio: o.p95 ? round(p.p95 / o.p95, 3) : null });
  }
  for (const l of newer.lanes ?? []) {
    const was = oldLane.get(`${newer.box}|${l.lane}`);
    if (was?.length && l.renderers?.length && !l.renderers.some((r) => was.includes(r))) out.baselineReset.push({ box: newer.box, lane: l.lane, from: was, to: l.renderers });
  }
  for (const p of newer.perf ?? []) if (p.status === 'baseline-reset' && !out.baselineReset.some((r) => r.lane === p.lane && r.box === p.box)) out.baselineReset.push({ box: p.box, lane: p.lane, from: [p.resetFrom], to: [p.renderer] });
  return out;
}

export function mergeSummaries(list) {
  const [first] = list;
  const merged = {
    version: 1, night: first.night, build: first.build, box: list.map((s) => s.box).join(' + '), kind: 'merged', boxes: list.map((s) => ({ box: s.box, build: s.build, verdict: s.verdict })),
    updateFailed: list.find((s) => s.updateFailed)?.updateFailed ?? null, notes: list.flatMap((s) => (s.notes ?? []).map((n) => `${s.box}: ${n}`)),
    lanes: list.flatMap((s) => (s.lanes ?? []).map((l) => ({ ...l, box: s.box }))), browserMix: {}, minutes: 0, runs: 0,
    selfTest: { ok: list.every((s) => s.selfTest?.ok !== false), perBox: Object.fromEntries(list.map((s) => [s.box, s.selfTest])), missed: list.flatMap((s) => s.selfTest?.missed ?? []), results: [], skipped: [] },
    fatal: [], warn: [], planted: list.flatMap((s) => (s.planted ?? []).map((p) => ({ ...p, box: s.box }))), leaks: list.flatMap((s) => (s.leaks ?? []).map((l) => ({ ...l, box: s.box }))), perf: list.flatMap((s) => s.perf ?? []), harness: list.flatMap((s) => (s.harness ?? []).map((h) => ({ ...h, box: s.box }))),
    skipped: list.flatMap((s) => s.skipped ?? []), degraded: Object.assign({}, ...list.map((s) => s.degraded ?? {})), abort: list.find((s) => s.abort)?.abort ?? null, power: list.map((s) => s.power).filter(Boolean),
    verdict: 'green', reasons: [], replays: list.flatMap((s) => s.replays ?? []), baselines: Object.assign({}, ...list.map((s) => s.baselines ?? {})),
  };
  for (const s of list) {
    merged.minutes = round(merged.minutes + (s.minutes ?? 0), 1);
    merged.runs += s.runs ?? 0;
    for (const [b, m] of Object.entries(s.browserMix ?? {})) merged.browserMix[b] = round((merged.browserMix[b] ?? 0) + m, 1);
    merged.verdict = worst(merged.verdict, s.verdict ?? 'green');
    merged.reasons.push(...(s.reasons ?? []).map((r) => `${s.box}: ${r}`));
  }
  for (const cat of ['fatal', 'warn']) {
    const map = new Map();
    for (const s of list) for (const g of s[cat] ?? []) {
      const cur = map.get(g.signature) ?? { ...g, count: 0, places: {}, lanes: [], boxes: [], runs: [] };
      cur.count += g.count;
      for (const [p, n] of Object.entries(g.places ?? {})) cur.places[p] = (cur.places[p] ?? 0) + n;
      cur.lanes = [...new Set([...cur.lanes, ...(g.lanes ?? []).map((l) => `${s.box}:${l}`)])];
      cur.boxes = [...new Set([...cur.boxes, s.box])];
      cur.runs = [...cur.runs, ...(g.runs ?? [])];
      cur.reproduced = cur.reproduced || g.reproduced;
      map.set(g.signature, cur);
    }
    merged[cat] = [...map.values()].map((g) => ({ ...g, onlyInOneLane: g.lanes.length === 1 })).sort((x, y) => y.count - x.count);
  }
  if (new Set(list.map((s) => s.build)).size > 1) { merged.verdict = worst(merged.verdict, 'incomplete'); merged.reasons.push(`the boxes played different builds: ${list.map((s) => `${s.box} ${String(s.build).slice(0, 8)}`).join(', ')}`); }
  return merged;
}

// ---- markdown ----------------------------------------------------------------------------------------------
const ICON = { green: 'GREEN', warn: 'GREEN with warnings', incomplete: 'INCOMPLETE', red: 'RED' };
const row = (cells) => `| ${cells.join(' | ')} |`;
const short = (s, n = 70) => { const t = String(s ?? ''); return t.length > n ? `${t.slice(0, n - 1)}...` : t; };

export function renderMarkdown(s, compare = null) {
  const L = [];
  L.push(`# Soak report ${s.night} (${s.box})`, '');
  L.push(`**Verdict: ${ICON[s.verdict] ?? s.verdict}**  `);
  L.push(`Build ${String(s.build).slice(0, 12)}, ${s.runs} runs, ${s.minutes} min played, browsers ${Object.entries(s.browserMix).map(([b, m]) => `${b} ${m} min`).join(', ') || 'none'}.`, '');
  if (s.updateFailed) L.push(`> **RED: the update failed** (${s.updateFailed.reason}). This night played ${s.updateFailed.fallback}, not the latest main.`, '');
  if (s.abort) L.push(`> **Night aborted (${s.abort.kind}): ${s.abort.reason}**`, '');
  if (s.reasons.length) { L.push('Why:'); for (const r of s.reasons) L.push(`- ${r}`); L.push(''); }
  for (const n of s.notes ?? []) L.push(`- Note: ${n}`);
  if ((s.notes ?? []).length) L.push('');
  const pw = [].concat(s.power ?? []);
  if (pw.length) for (const p of pw) L.push(`- Power: ${p.line ?? p}`);
  if (pw.length) L.push('');

  L.push('## Self-test (planted faults)', '');
  if (s.selfTest?.ok === null && !s.selfTest?.perBox) L.push('Did not run.', '');
  else {
    L.push(row(['plant', 'caught', 'detail']), row(['---', '---', '---']));
    for (const r of s.selfTest.results ?? []) L.push(row([r.plant, r.caught ? 'yes' : '**MISSED**', short(r.detail, 90)]));
    for (const r of s.selfTest.skipped ?? []) L.push(row([r.plant, 'skipped', r.why]));
    for (const [b, t] of Object.entries(s.selfTest.perBox ?? {})) L.push(row([`${b}`, t?.ok ? 'all caught' : t?.ok === false ? `**MISSED ${t.missed.join(', ')}**` : 'did not run', '']));
    L.push('');
  }

  L.push('## Lanes', '', row(['lane', 'gpu', 'browser', 'renderer', 'minutes', 'planned', 'runs', 'fallbacks', 'crashes', 'only in this lane']), row(Array(10).fill('---')));
  for (const l of s.lanes) L.push(row([`${l.box ? `${l.box} ` : ''}${l.lane}`, `${l.gpu}${l.angle ? `+${l.angle}` : ''}`, l.browser, short(l.renderers.join('; ') || '?', 60), l.minutes, l.plannedMinutes, l.runs, l.fallbacks, l.crashes, l.onlyHere.length || '']));
  L.push('');

  L.push(`## Fatal groups (${s.fatal.length})`, '');
  if (!s.fatal.length) L.push('None.', '');
  for (const g of s.fatal) {
    L.push(`- **${short(g.signature, 140)}**: ${g.count} run(s) in lanes ${(g.lanes ?? []).join(', ')}${g.onlyInOneLane ? ' (only one lane)' : ''}${g.reproduced ? ', reproduced on the same-seed repeat' : ''}`, `  - replay: \`${g.replay}\``);
  }
  if (s.fatal.length) L.push('');
  L.push(`## Leaks (${s.leaks.length})`, '');
  if (!s.leaks.length) L.push('None.', '');
  for (const l of s.leaks) L.push(`- ${l.box ? `${l.box} ` : ''}lane ${l.lane}, ${l.place}: ${l.message}`);
  if (s.leaks.length) L.push('');
  if ((s.planted ?? []).length) {
    L.push('## Planted by the fault injector (not the game)', '');
    for (const p of s.planted) L.push(`- ${p.fault}: ${short(p.message, 110)} x${p.count}${p.box ? ` (${p.box})` : ''}`);
    L.push('');
  }
  L.push(`## Warnings (${s.warn.length} groups)`, '');
  if (!s.warn.length) L.push('None.', '');
  for (const g of s.warn.slice(0, 15)) L.push(`- ${short(g.signature, 140)} x${g.count} (lanes ${(g.lanes ?? []).join(', ')})`);
  if (s.warn.length) L.push('');
  if (s.harness.length) {
    L.push('## Harness problems (never count towards the build)', '');
    for (const h of s.harness) L.push(`- lane ${h.lane}: ${h.kind} in ${h.job} (attempt ${h.attempt}${h.minutes ? `, ${h.minutes} min played` : ''}${h.final ? ', not recovered' : ''}): ${short(h.message, 120)}`);
    L.push('');
  }
  if (s.skipped.length) { L.push('## Skipped jobs', ''); for (const k of s.skipped) L.push(`- ${k.id} (${k.lane}): ${k.reason}`); L.push(''); }

  const bad = s.perf.filter((p) => p.status === 'regression'); const reset = s.perf.filter((p) => p.status === 'baseline-reset');
  L.push(`## Perf (p95 frame ms; hardware lanes judged at ${PERF_RATIO}x and +${PERF_MS} ms, software at ${PERF_RATIO_SOFTWARE}x)`, '');
  L.push(`${s.perf.length} series, ${bad.length} regressions, ${reset.length} with a reset baseline.`, '');
  if (bad.length || reset.length) {
    L.push(row(['series', 'p95', 'baseline', 'ratio', 'delta', 'status']), row(Array(6).fill('---')));
    for (const p of [...bad, ...reset]) L.push(row([short(p.key, 90), p.p95, p.baseline ?? '', p.ratio ?? '', p.delta ?? '', p.status === 'baseline-reset' ? `baseline reset (was ${short(p.resetFrom, 40)})` : p.status]));
    L.push('');
  }
  if (compare) {
    L.push(`## Compared with ${compare.older.night} (${String(compare.older.build).slice(0, 8)}, ${compare.older.verdict})`, '');
    for (const cat of ['fatal', 'warn', 'leak']) {
      const g = compare.groups[cat];
      L.push(`- ${cat}: ${g.new.length} new, ${g.fixed.length} fixed, ${g.still.length} still present`);
      for (const k of g.new) L.push(`  - NEW ${short(k, 120)}`);
      for (const k of g.fixed) L.push(`  - fixed ${short(k, 120)}`);
    }
    const moved = compare.perf.filter((p) => Math.abs(p.delta) >= 0.5).sort((x, y) => Math.abs(y.delta) - Math.abs(x.delta)).slice(0, 10);
    if (moved.length) { L.push('', 'Biggest perf moves:'); for (const p of moved) L.push(`- ${short(p.key, 90)}: ${p.older} -> ${p.newer} ms (${p.delta >= 0 ? '+' : ''}${p.delta})`); }
    for (const r of compare.baselineReset) L.push(`- baseline reset: ${r.box} lane ${r.lane} renderer changed from ${r.from.join('; ')} to ${r.to.join('; ')}`);
    L.push('');
  }
  if (s.replays.length) { L.push('## Replays', ''); for (const r of s.replays) L.push(`- ${short(r.signature, 100)}${r.reproduced ? ' (reproduced)' : ''}: \`${r.command}\``); L.push(''); }
  return `${L.join('\n')}\n`;
}

// ---- reading a night off the disk ----------------------------------------------------------------------------
export function readSamplesFile(file) {
  const out = [];
  try { for (const line of readFileSync(file, 'utf8').split('\n')) { if (!line.trim()) continue; try { out.push(JSON.parse(line)); } catch { /* torn */ } } } catch { /* none */ }
  return out;
}

export function collectRuns(out, night) {
  const runs = [];
  for (const result of night.results ?? []) {
    if (!result.run) continue; // the soak itself failed; nothing was written
    const dir = join(out, result.run);
    const run = readJson(join(dir, 'run.json'));
    if (!run && !existsSync(join(dir, 'crash.json'))) continue;
    runs.push({ result, run, crash: readJson(join(dir, 'crash.json')), harness: readJson(join(dir, 'harness.json')), samples: readSamplesFile(join(dir, 'samples.ndjson')) });
  }
  return runs;
}

export function powerLine(file, now = Date.now()) {
  try {
    const lines = readFileSync(file, 'utf8').trim().split('\n');
    const age = now - statSync(file).mtimeMs;
    return age < 16 * 3600e3 ? { ok: true, line: lines[lines.length - 1] } : { ok: false, line: `restore not confirmed since ${new Date(statSync(file).mtimeMs).toISOString().slice(0, 16)} (check the screen settings)` };
  } catch { return { ok: false, line: 'restore not confirmed: ~/soak/power-restored.txt not found (check the screen settings)' }; }
}

export async function writeReport({ out, key = nightKey(), compare = null, baselinesFile = join(out, 'baselines.json'), update = true, powerFile = join(homedir(), 'soak', 'power-restored.txt') }) {
  const dir = join(out, key);
  const night = readJson(join(dir, 'night.json'));
  if (!night) throw new Error(`no night.json in ${dir}`);
  const baselines = readJson(baselinesFile) ?? { version: 1, entries: {} };
  const power = night.kind === 'mac' || (night.lanes ?? []).some((l) => l.gpu === 'mac') ? null : powerLine(powerFile);
  const summary = buildSummary({ night, runs: collectRuns(out, night), baselines, power });
  const cmp = compare ? compareSummaries(readJson(compare), summary) : null;
  writeFileSync(join(dir, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  writeFileSync(join(dir, 'report.md'), renderMarkdown(summary, cmp));
  if (update && (summary.verdict === 'green' || summary.verdict === 'warn')) writeFileSync(baselinesFile, `${JSON.stringify(updateBaselines(baselines, summary.perf), null, 2)}\n`);
  return summary;
}

// ---- CLI -----------------------------------------------------------------------------------------------------
if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const a = process.argv.slice(2);
  const val = (f) => { const i = a.indexOf(f); return i >= 0 ? a[i + 1] : null; };
  (async () => {
    if (a.includes('--merge')) {
      const files = a.slice(a.indexOf('--merge') + 1).filter((x, i, arr) => !x.startsWith('--') && !['--dir', '--compare'].includes(arr[i - 1]));
      if (files.length < 2) throw new Error('--merge needs two or more summary.json files');
      const merged = mergeSummaries(files.map((f) => JSON.parse(readFileSync(f, 'utf8'))));
      const dir = resolve(val('--dir') ?? join('soak-reports', merged.night));
      mkdirSync(dir, { recursive: true });
      const cmp = val('--compare') ? compareSummaries(readJson(val('--compare')), merged) : null;
      writeFileSync(join(dir, 'summary.json'), `${JSON.stringify(merged, null, 2)}\n`);
      writeFileSync(join(dir, 'report.md'), renderMarkdown(merged, cmp));
      console.log(`wrote ${join(dir, 'report.md')}: ${merged.verdict}`);
      return;
    }
    const out = resolve(val('--out') ?? 'soak-out');
    const s = await writeReport({ out, key: val('--night') ?? nightKey(), compare: val('--compare'), baselinesFile: val('--baselines') ?? join(out, 'baselines.json'), update: !a.includes('--no-update') });
    console.log(`wrote ${join(out, s.night, 'report.md')}: ${s.verdict}`);
  })().catch((e) => { console.error(e.message); process.exit(1); });
}

