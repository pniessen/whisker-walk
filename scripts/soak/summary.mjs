// soak-out/summary.json: every run folder's run.json and crash.json, crashes grouped.
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { groupCrashes } from './groups.mjs';
import { plantedFault } from './report.mjs';

const readJson = (file) => { try { return JSON.parse(readFileSync(file, 'utf8')); } catch { return null; } };

export function writeSummary(outRoot) {
  const runs = [];
  const crashes = [];
  const warned = [];
  if (existsSync(outRoot)) {
    for (const d of readdirSync(outRoot).sort()) {
      const run = readJson(join(outRoot, d, 'run.json'));
      if (!run) continue;
      runs.push(run);
      for (const w of run.warnings ?? []) if (!plantedFault(w, run)) warned.push({ kind: w.kind, entries: [w], runName: d, place: run.args?.place ?? '?', replay: run.replay, message: w.message });
      const crash = readJson(join(outRoot, d, 'crash.json'));
      if (crash) crashes.push({ ...crash, runName: d });
    }
  }
  const summary = {
    updated: new Date().toISOString(),
    runs: runs.length,
    cleanRuns: runs.filter((r) => r.status === 'ok').length,
    warnRuns: runs.filter((r) => r.status === 'warn').length,
    harnessRuns: runs.filter((r) => r.status === 'harness').length, // wrong or software GL: never counted as a crash
    crashedRuns: crashes.length,
    minutesPlayed: Math.round(runs.reduce((n, r) => n + (r.minutes ?? 0), 0) * 10) / 10,
    groups: groupCrashes(crashes),
    warnGroups: groupCrashes(warned),
  };
  writeFileSync(join(outRoot, 'summary.json'), `${JSON.stringify(summary, null, 2)}\n`);
  return summary;
}
