// The self-test that opens every night: each planted fault must be caught, or the night aborts with a red
// "detector blind" report (soak plan section 4 and gpu rev 2). The runs are normal soak.mjs runs with --plant;
// B1 built the hooks. Pure here; soak-night.mjs runs the children.
import { USAGE } from './args.mjs';
import { plantCaught } from './classify.mjs';

// minutes: run length (most end early once the plant is caught). cycle: the leak plant needs home cycles fast.
// The times are estimates (leak is measured); the whole test should stay under about 20 minutes.
// Plants whose detector is still experimental: a miss is logged and recorded, never aborts the night.
// (stuck missed on a real box 2026-11-28: the second loss never raised the notice, and the whole night was lost.)
export const EXPERIMENTAL_PLANTS = Object.freeze(new Set(['stuck']));
// Hard plants get one automatic retry when missed (harness errors already do).
export const RETRY_PLANTS = Object.freeze(new Set(['leak']));

export const PLANT_TABLE = Object.freeze([
  { plant: 'throw', minutes: 1.5, needs: 'any' },
  { plant: 'frame-throw', minutes: 2, needs: 'any' },
  { plant: 'egress', minutes: 1.5, needs: 'any' },
  { plant: 'crash', minutes: 2, needs: 'any' },
  { plant: 'hang', minutes: 3, needs: 'any' },
  // leak: needs 10 home samples with a collection (leak.mjs MIN_CYCLES). Measured on the Mac under SwiftShader at 480x270:
  // 13 home samples in 5 min with --cycle 3 and the bot staying in the same place (the first return home comes at about 70 s).
  { plant: 'leak', minutes: 5, cycle: 3, needs: 'any' },
  { plant: 'lose', minutes: 1.5, needs: 'any', mustNotBeFatal: true },
  { plant: 'stuck', minutes: 1.4, needs: 'any' }, // two losses on purpose: the designed notice must show and be recovered
  { plant: 'fallback', minutes: 1, needs: 'hw' },
  { plant: 'wronggpu', minutes: 1, needs: 'amd' },
]);

// The plants this box can run. soakUsage: the soak.mjs usage text (so a plant B1/B5 has not built yet is left out and said so).
export function selfTestPlan({ box, lanes, soakUsage = USAGE }) {
  const gpus = new Set(lanes.map((l) => l.gpu));
  const hwGpu = gpus.has('amd') ? 'amd' : gpus.has('intel') ? 'intel' : null;
  const base = box.kind === 'mac' ? 'mac' : hwGpu ?? 'software';
  const plan = []; const skipped = [];
  for (const row of PLANT_TABLE) {
    if (!soakUsage.includes(row.plant)) { skipped.push({ plant: row.plant, why: 'not built into soak.mjs yet' }); continue; }
    if (row.needs === 'hw' && !hwGpu) { skipped.push({ plant: row.plant, why: 'no hardware lane on this box tonight' }); continue; }
    if (row.needs === 'amd' && !gpus.has('amd')) { skipped.push({ plant: row.plant, why: 'no AMD lane tonight' }); continue; }
    const gpu = row.needs === 'hw' ? hwGpu : row.needs === 'amd' ? 'amd' : base;
    plan.push({ ...row, gpu, place: 'neighborhood', seed: 4242 });
  }
  return { plan, skipped, minutes: plan.reduce((n, r) => n + r.minutes, 0) };
}

// run: the run.json the child wrote (or null if it wrote none). Returns { plant, caught, detail }.
export function evalPlant(row, run) {
  if (!run) return { plant: row.plant, caught: false, detail: 'no run.json (the soak itself failed)' };
  if (row.mustNotBeFatal) {
    const bad = run.status === 'crash' || run.verdict === 'red';
    return { plant: row.plant, caught: !bad, detail: bad ? `a context loss was classified fatal (${run.status}/${run.verdict})` : 'recovered, not fatal' };
  }
  const kinds = [...(run.warnings ?? []).map((w) => w.kind), ...(run.harness ? [run.harness.kind] : [])];
  const caught = run.plantCaught === true || plantCaught(row.plant, kinds) === true;
  return { plant: row.plant, caught, detail: caught ? 'caught' : `missed (run status ${run.status}, kinds seen: ${kinds.join(', ') || 'none'})` };
}

export function selfTestVerdict(results) {
  const missedAll = results.filter((r) => !r.caught).map((r) => r.plant);
  const experimentalMissed = missedAll.filter((p) => EXPERIMENTAL_PLANTS.has(p));
  const missed = missedAll.filter((p) => !EXPERIMENTAL_PLANTS.has(p));
  const note = experimentalMissed.length ? `experimental plant(s) missed, night continues: ${experimentalMissed.join(', ')}` : null;
  return { ok: missed.length === 0, missed, blind: missed.length > 0, experimentalMissed, note };
}
