import { describe, it, expect } from 'vitest';
import { mkdtempSync, mkdirSync, writeFileSync, existsSync, utimesSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { adaptLanes, boxLimits, checkHost, clampThrottle, isAppleSilicon, loadBoxes, NEVER_HOSTS } from '../scripts/soak/box.mjs';
import { buildNight, degradeLane, laneMinutes, markDone, newQueue, nextJob, recordResult, reuseQueue, runMinutes, HEAVY, LEAK_SET } from '../scripts/soak/queue.mjs';
import { cleanChromeTmp, dropEndPngs, enforceCap, heartbeatStale, nightKey, rotateLog } from '../scripts/soak/hygiene.mjs';
import { evalPlant, EXPERIMENTAL_PLANTS, RETRY_PLANTS, selfTestPlan, selfTestVerdict } from '../scripts/soak/selftest.mjs';
import { jobArgs, parseNightArgs, parseUpdateFailed, resolveBuilds } from '../scripts/soak-night.mjs';
import { ALL_PLACES } from '../scripts/soak/save.mjs';
import { parseSoakArgs } from '../scripts/soak/args.mjs';

const boxes = loadBoxes();
const dell = { name: 'P3630', ...boxes.P3630 };
const mac = { name: 'MACBOOK', ...boxes['Peters-MacBook-Pro-754'] };
const dellLanes = adaptLanes(dell).lanes;
const macLanes = adaptLanes(mac, { safari: true }).lanes;
const night = (box, lanes, key, extra = {}) => buildNight({ box: box.name, lanes, key, hours: 10, builds: { web: 'dist', ios: 'dist-ios' }, selfTestMinutes: 15, ...extra });
const nights = (n, f) => Array.from({ length: n }, (_, i) => f(`2026-12-${String((i % 28) + 1).padStart(2, '0')}-${i}`));
const sumLanes = (list) => list.reduce((m, jobs) => { for (const [k, v] of Object.entries(laneMinutes(jobs))) m[k] = (m[k] ?? 0) + v; return m; }, {});

describe('soak host allow-list', () => {
  it('boxes.json names the five soak boxes (never the owner M2 Mac)', () => {
    expect(Object.keys(boxes)).toEqual(['P3630', 'Peters-MacBook-Pro-754', 'pniessen-gigabyte', 'Macs-Mac-mini', 'Peters-Mac-mini']);
    for (const n of Object.keys(boxes)) expect(NEVER_HOSTS).not.toContain(n.split('.')[0].toLowerCase());
  });
  it('accepts the M2 Pro Mac mini only with its own exact chip; its opt-in is the only Apple-silicon one', () => {
    const m = { hostname: 'Peters-Mac-mini.local', arch: 'arm64', platform: 'darwin', boxes };
    expect(checkHost({ ...m, cpuModel: 'Apple M2 Pro' })).toMatchObject({ ok: true, name: 'Peters-Mac-mini' });
    for (const cpuModel of ['Apple M2 Max', 'Apple M2', 'Apple M4 Pro', '']) {
      const r = checkHost({ ...m, cpuModel });
      expect(r.ok).toBe(false);
      expect(r.reason).toMatch(/Apple-silicon/);
    }
    expect(Object.entries(boxes).filter(([, b]) => b.appleSilicon).map(([n]) => n)).toEqual(['Peters-Mac-mini']);
  });
  it("refuses the owner's Macs by name even if listed with an Apple-silicon opt-in", () => {
    for (const h of ['MacBook-M2-Max.local', 'macbook-m2-max', 'Peters-MacBook-Pro.local']) {
      const named = { ...boxes, [h.split('.')[0]]: { cpu: 'Apple M2 Max', appleSilicon: true, kind: 'mac', platform: 'darwin', lanes: [] } };
      const r = checkHost({ hostname: h, cpuModel: 'Apple M2 Max', arch: 'arm64', platform: 'darwin', boxes: named });
      expect(r.ok).toBe(false);
      expect(r.reason).toMatch(/owner's own Mac/);
    }
  });
  it('refuses an Apple-silicon box whose opt-in has no cpu or is not exactly true', () => {
    for (const entry of [{ appleSilicon: true }, { appleSilicon: 'yes', cpu: 'Apple M3' }, { cpu: 'Apple M3' }]) {
      const named = { m3: { ...entry, kind: 'mac', platform: 'darwin', lanes: [] } };
      expect(checkHost({ hostname: 'm3', cpuModel: 'Apple M3', arch: 'arm64', platform: 'darwin', boxes: named }).ok).toBe(false);
    }
  });
  it('accepts the Intel MacBook by its full and its short hostname', () => {
    const intel = 'Intel(R) Core(TM) i7-8569U CPU @ 2.80GHz';
    for (const h of ['Peters-MacBook-Pro-754.local', 'Peters-MacBook-Pro-754']) expect(checkHost({ hostname: h, cpuModel: intel, arch: 'x64', platform: 'darwin', boxes })).toMatchObject({ ok: true, name: 'Peters-MacBook-Pro-754' });
  });
  it("refuses the owner's M2 Mac: not on the list, and an Apple-silicon CPU", () => {
    const r = checkHost({ hostname: 'Peters-MacBook-Pro.local', cpuModel: 'Apple M2 Max', arch: 'arm64', platform: 'darwin', boxes });
    expect(r.ok).toBe(false);
    // even under the Intel MacBook's own name the M2 CPU string refuses
    expect(checkHost({ hostname: 'Peters-MacBook-Pro-754.local', cpuModel: 'Apple M2 Max', arch: 'arm64', platform: 'darwin', boxes }).ok).toBe(false);
    expect(checkHost({ hostname: 'Peters-MacBook-Pro', cpuModel: 'Intel(R) Core(TM) i7-8569U CPU @ 2.80GHz', arch: 'x64', platform: 'darwin', boxes }).ok).toBe(false);
  });
  it('accepts the Dell by hostname (case and domain ignored)', () => {
    expect(checkHost({ hostname: 'p3630.local', cpuModel: 'Intel(R) Xeon(R) E-2124G', arch: 'x64', platform: 'linux', boxes })).toMatchObject({ ok: true, name: 'P3630' });
  });
  it('refuses an unknown host, a placeholder, a wrong platform and every Apple-silicon CPU without an opt-in', () => {
    expect(checkHost({ hostname: 'Peters-MacBook-Pro', cpuModel: 'Intel(R) Core(TM) i7', arch: 'x64', platform: 'darwin', boxes }).ok).toBe(false);
    expect(checkHost({ hostname: 'x', cpuModel: 'Intel', arch: 'x64', platform: 'darwin', boxes: { x: { placeholder: true, platform: 'darwin', lanes: [] } } }).reason).toMatch(/placeholder/);
    expect(checkHost({ hostname: 'P3630', cpuModel: 'Intel', arch: 'x64', platform: 'darwin', boxes }).reason).toMatch(/linux box/);
    // even a listed hostname is refused on an M-series CPU unless its entry opts in
    const named = { ...boxes, 'M2-Mac': { kind: 'mac', platform: 'darwin', lanes: [] } };
    const r = checkHost({ hostname: 'm2-mac', cpuModel: 'Apple M2 Max', arch: 'arm64', platform: 'darwin', boxes: named });
    expect(r.ok).toBe(false);
    expect(r.reason).toMatch(/Apple-silicon/);
    expect(isAppleSilicon({ cpuModel: '', arch: 'arm64', platform: 'darwin' })).toBe(true);
    expect(isAppleSilicon({ cpuModel: 'Intel(R) Core(TM) i7-8569U', arch: 'x64', platform: 'darwin' })).toBe(false);
  });
});

describe('lanes adapted to the machine', () => {
  it('has the rev 2 shares on the Dell and 50/50 on the Mac', () => {
    expect(Object.fromEntries(dellLanes.map((l) => [l.lane, l.share]))).toEqual({ A: 55, I: 25, C: 15, V: 5 });
    expect(Object.fromEntries(macLanes.map((l) => [l.lane, l.share]))).toEqual({ R: 50, W: 50 });
  });
  it('folds Safari into Chrome when Safari is not available', () => {
    const r = adaptLanes(mac, { safari: false });
    expect(r.lanes).toHaveLength(1);
    expect(r.lanes[0]).toMatchObject({ lane: 'R', share: 100, browser: 'chrome' });
    expect(r.notes[0]).toMatch(/Safari/);
  });
  it('runs lane C only without a Wayland session, and moves a missing render node to the other hardware lane', () => {
    expect(adaptLanes(dell, { wayland: false })).toMatchObject({ lanes: [{ lane: 'C', share: 100 }] });
    expect(adaptLanes(dell, { wayland: false }).notes[0]).toMatch(/Wayland/);
    const noIntel = adaptLanes(dell, { renderD128: false });
    expect(noIntel.lanes.map((l) => [l.lane, l.share])).toEqual([['A', 80], ['C', 15], ['V', 5]]);
    const noAmd = adaptLanes(dell, { renderD129: false });
    expect(noAmd.lanes.map((l) => [l.lane, l.share])).toEqual([['I', 85], ['C', 15]]);
  });
});

describe('soak queue v2: job generation', () => {
  it('is a pure function of the box and the night', () => {
    expect(night(dell, dellLanes, 'k1')).toEqual(night(dell, dellLanes, 'k1'));
    expect(night(dell, dellLanes, 'k1').map((j) => j.seed)).not.toEqual(night(dell, dellLanes, 'k2').map((j) => j.seed));
    const ids = night(dell, dellLanes, 'k1').map((j) => j.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
  it('carries class, profile, lane, browser, build, rung, faults and places on every job', () => {
    for (const j of night(dell, dellLanes, 'k1')) {
      expect(['S', 'L', 'X', 'M']).toContain(j.class);
      expect(['A', 'I', 'C', 'V']).toContain(j.lane);
      expect(j.places.length).toBeGreaterThan(0);
      expect(j.places[0]).toBe(j.place);
      expect(j.places.every((p) => ALL_PLACES.includes(p))).toBe(true);
      expect(Array.isArray(j.faults)).toBe(true);
      expect(['web', 'ios']).toContain(j.build);
      expect(['chrome']).toContain(j.browser);
      expect(Number.isInteger(j.seed) && j.seed >= 0 && j.seed <= 4294967295).toBe(true);
      expect(j.minutes).toBeGreaterThan(0);
    }
  });
  it('keeps the lane shares of the Dell within 2 points over many nights', () => {
    const total = sumLanes(nights(40, (k) => night(dell, dellLanes, k)));
    const all = Object.values(total).reduce((a, b) => a + b, 0);
    const want = { A: 55, I: 25, C: 15, V: 5 };
    for (const [lane, share] of Object.entries(want)) expect(Math.abs((total[lane] / all) * 100 - share)).toBeLessThan(2);
  });
  it('keeps Chrome and Safari at 50/50 on the Mac, and all Chrome when Safari is missing', () => {
    const total = sumLanes(nights(30, (k) => night(mac, macLanes, k)));
    const all = total.R + total.W;
    expect(Math.abs((total.W / all) * 100 - 50)).toBeLessThan(2);
    expect(nights(5, (k) => night(mac, macLanes, k)).flat().filter((j) => j.lane === 'W').every((j) => j.browser === 'safari')).toBe(true);
    const alone = adaptLanes(mac, { safari: false }).lanes;
    expect(night(mac, alone, 'k').every((j) => j.browser === 'chrome' && j.lane === 'R')).toBe(true);
  });
  it('holds the shares in every long prefix of the night too', () => {
    const jobs = night(dell, dellLanes, 'k1');
    let first = 0; const got = {};
    for (const j of jobs) { got[j.lane] = (got[j.lane] ?? 0) + j.minutes; first += j.minutes; if (first > 300) break; }
    expect(got.A / first).toBeGreaterThan(0.35);
    expect(got.I).toBeGreaterThan(0);
  });
  it('weights Reef and Moon three times', () => {
    const jobsAll = nights(40, (k) => night(dell, dellLanes, k)).flat().filter((j) => j.class === 'S' && j.lane === 'I');
    const count = (p) => jobsAll.filter((j) => j.place === p).length;
    const others = ALL_PLACES.filter((p) => !HEAVY[p]).map(count);
    const mean = others.reduce((a, b) => a + b, 0) / others.length;
    expect(count('reef') / mean).toBeGreaterThan(2);
    expect(count('moon') / mean).toBeGreaterThan(2);
  });
  it('gives the stress lane A the marathon and a leak cycle, one each, the leak run on the fixed set without faults', () => {
    for (const k of ['a', 'b', 'c']) {
      const jobs = night(dell, dellLanes, k);
      const m = jobs.filter((j) => j.class === 'M'); const x = jobs.filter((j) => j.class === 'X');
      expect(m).toHaveLength(1); expect(m[0].lane).toBe('A'); expect(m[0].minutes).toBe(180);
      expect(new Set(m[0].places).size).toBe(ALL_PLACES.length);
      expect(x.length).toBeGreaterThanOrEqual(1);
      for (const j of x) { expect(j.places).toEqual(LEAK_SET); expect(j.faults).toEqual([]); expect(j.cycle).toBeGreaterThan(0); }
    }
  });
  it('puts ipad7 jobs on throttle 6 (rung 7 in the stress lane), and F8 only with a stub build, F11 only on the web build', () => {
    const jobs = nights(15, (k) => night(dell, dellLanes, k)).flat();
    for (const j of jobs.filter((x) => x.profile === 'ipad7')) { expect(j.throttle).toBe(6); if (j.lane === 'A') expect(j.rung).toBe(7); }
    expect(jobs.some((j) => j.faults.includes('F8'))).toBe(false);
    for (const j of jobs.filter((x) => x.faults.includes('F11'))) expect(j.build).toBe('web');
    const withStub = nights(15, (k) => night(dell, dellLanes, k, { builds: { web: 'dist', ios: 'dist-ios', stub: 'dist-stub' } })).flat();
    for (const j of withStub.filter((x) => x.faults.includes('F8'))) expect(j.build).toBe('stub');
    expect(withStub.some((j) => j.faults.includes('F8'))).toBe(true);
  });
  it('makes the software lane mirror the Reef and Moon S seeds of A and I', () => {
    const jobs = night(dell, dellLanes, 'k1');
    const byId = new Map(jobs.map((j) => [j.id, j]));
    const mirrors = jobs.filter((j) => j.mirrorOf);
    expect(mirrors.length).toBeGreaterThan(5);
    for (const m of mirrors) {
      const src = byId.get(m.mirrorOf);
      expect(['A', 'I']).toContain(src.lane);
      expect(m.lane).toBe('C'); expect(m.gpu).toBe('software');
      expect(m).toMatchObject({ seed: src.seed, place: src.place, cat: src.cat, profile: src.profile, rung: src.rung, throttle: src.throttle });
      expect(HEAVY[m.place]).toBeTruthy();
    }
  });
  it('passes the lane and build to soak.mjs, leaving out flags it does not know yet', () => {
    const j = night(dell, dellLanes, 'k1').find((x) => x.lane === 'V');
    const usage = 'usage: soak.mjs [--gpu a] [--angle b]';
    const a = jobArgs(j, { out: 'o', root: '/r' }, 3, { builds: { web: 'dist' }, usage });
    expect(a.slice(a.indexOf('--gpu'), a.indexOf('--gpu') + 2)).toEqual(['--gpu', 'amd']);
    expect(a.slice(a.indexOf('--angle'), a.indexOf('--angle') + 2)).toEqual(['--angle', 'vulkan']);
    expect(a.slice(a.indexOf('--minutes'), a.indexOf('--minutes') + 2)).toEqual(['--minutes', '3.00']);
    expect(a[a.indexOf('--dist') + 1]).toBe('/r/dist');
    const withFaults = night(dell, dellLanes, 'k1').find((x) => x.faults.length);
    expect(jobArgs(withFaults, { out: 'o' }, 3, { usage })).not.toContain('--faults');
    expect(jobArgs(withFaults, { out: 'o' }, 3, { usage: `${usage} [--faults F]` })).toContain('--faults');
    const f8 = jobArgs({ ...withFaults, faults: ['F8'], seed: 12345 }, { out: 'o' }, 3, { usage: `${usage} [--faults F] [--stub-port N]` });
    expect(f8).toContain('--stub-port');
    expect(f8[f8.indexOf('--stub-port') + 1]).toBe(42345);
    expect(jobArgs(withFaults, { out: 'o' }, 3, { usage: `${usage} [--faults F] [--stub-port N]` })).not.toContain('--stub-port');
    const safari = night(mac, macLanes, 'k1').find((x) => x.browser === 'safari');
    expect(jobArgs(safari, { out: 'o' }, 3, { usage: `${usage} [--browser x]` })).toContain('--browser');
  });
  it('a planned list of places reaches soak.mjs, and soak.mjs takes it', () => {
    const j = night(dell, dellLanes, 'k1').find((x) => x.places.length > 1);
    const a = jobArgs(j, { out: 'o', root: '/r' }, 3).map(String);
    expect(parseSoakArgs(a, 'linux')).toMatchObject({ place: j.place, places: j.places });
  });
  it('refuses unknown places and takes a few options', () => {
    expect(() => parseNightArgs(['--places', 'nowhere'])).toThrow(/unknown place/);
    expect(() => parseNightArgs(['--box', 'P3630'])).toThrow(/--plan/);
    expect(parseNightArgs(['--plan', '--box', 'P3630', '--hours', '2'])).toMatchObject({ plan: true, box: 'P3630', hours: 2 });
  });
});

describe('soak queue v2: resume, repeat and skip rules', () => {
  const jobs = night(dell, dellLanes, 'k1');
  const fresh = () => newQueue({ jobs, night: 'k1', box: 'P3630', endAt: 'x' });
  it('resumes after the done jobs, only for the same night and box', () => {
    let q = markDone(markDone(fresh(), jobs[0].id), jobs[1].id);
    expect(nextJob(q).id).toBe(jobs[2].id);
    const again = reuseQueue(JSON.parse(JSON.stringify(q)), fresh());
    expect(again.done).toHaveLength(2);
    expect(reuseQueue(JSON.parse(JSON.stringify(q)), { ...fresh(), night: 'k2' }).done).toHaveLength(0);
    expect(reuseQueue(JSON.parse(JSON.stringify(q)), { ...fresh(), box: 'other' }).done).toHaveLength(0);
    expect(reuseQueue(null, fresh()).done).toEqual([]);
    q = { ...q, version: 1 };
    expect(reuseQueue(q, fresh()).done).toEqual([]);
  });
  it('gives the last run only what is left of the night', () => {
    expect(runMinutes({ perRun: 45, msLeft: 3600e3 })).toBe(45);
    expect(runMinutes({ perRun: 4, msLeft: 90e3 })).toBe(1.5);
    expect(runMinutes({ perRun: 4, msLeft: -5 })).toBe(0);
  });
  it('repeats a crashed job once with the same seed (repro 1/2, 2/2), then moves on', () => {
    const job = jobs[0];
    let r = recordResult(fresh(), job, { code: 3, run: 'run-a' });
    expect(r.action).toBe('repro'); expect(r.repro).toBe('1/2');
    expect(nextJob(r.queue).id).toBe(job.id); // the same job, so the same seed
    r = recordResult(r.queue, job, { code: 3, run: 'run-b' });
    expect(r.action).toBe('done'); expect(r.repro).toBe('2/2');
    expect(nextJob(r.queue).id).not.toBe(job.id);
    expect(r.queue.results.map((x) => x.repro)).toEqual(['1/2', '2/2']);
  });
  it('a crash that does not repeat is still recorded, a clean run is done at once', () => {
    let r = recordResult(fresh(), jobs[0], { code: 3, run: 'a' });
    r = recordResult(r.queue, jobs[0], { code: 0, run: 'b' });
    expect(r.action).toBe('done');
    expect(recordResult(fresh(), jobs[1], { code: 0 }).action).toBe('done');
  });
  it('skips a job that fails twice with a harness error and reports it', () => {
    let r = recordResult(fresh(), jobs[0], { code: 1 });
    expect(r.action).toBe('retry');
    r = recordResult(r.queue, jobs[0], { code: 1 });
    expect(r.action).toBe('skip');
    expect(r.queue.skipped).toEqual([expect.objectContaining({ id: jobs[0].id, reason: expect.stringMatching(/twice/) })]);
    expect(nextJob(r.queue).id).not.toBe(jobs[0].id);
  });
  it('a GL problem twice moves the lane to software, or skips its jobs on a box without it', () => {
    const job = jobs.find((j) => j.lane === 'A');
    let r = recordResult(fresh(), job, { code: 4 });
    expect(r.action).toBe('retry');
    r = recordResult(r.queue, job, { code: 4 });
    expect(r.action).toBe('degrade');
    const q = degradeLane(r.queue, 'A', { reason: 'gl-fallback', hasSoftware: true });
    const left = q.jobs.filter((j) => !q.done.includes(j.id));
    expect(left.some((j) => j.movedFrom === 'A')).toBe(true);
    expect(left.every((j) => j.lane !== 'A')).toBe(true);
    expect(left.filter((j) => j.movedFrom).every((j) => j.gpu === 'software' && j.lane === 'C')).toBe(true);
    expect(q.degraded.A).toMatchObject({ to: 'C' });
    const none = degradeLane(r.queue, 'A', { reason: 'x', hasSoftware: false });
    expect(none.skipped.length).toBeGreaterThan(0);
  });
});

describe('soak self-test', () => {
  const usage = 'usage: --plant throw|frame-throw|hang|crash|egress|fallback|wronggpu|leak';
  it('plans every plant the box can run and says what it left out', () => {
    const p = selfTestPlan({ box: dell, lanes: dellLanes, soakUsage: usage });
    expect(p.plan.map((r) => r.plant)).toEqual(['throw', 'frame-throw', 'egress', 'crash', 'hang', 'leak', 'fallback', 'wronggpu']);
    expect(p.plan.find((r) => r.plant === 'wronggpu').gpu).toBe('amd');
    expect(p.skipped.map((s) => s.plant)).toEqual(['lose', 'stuck']);
    const soft = selfTestPlan({ box: dell, lanes: adaptLanes(dell, { wayland: false }).lanes, soakUsage: usage });
    expect(soft.plan.map((r) => r.plant)).not.toContain('fallback');
    expect(soft.plan.every((r) => r.gpu === 'software')).toBe(true);
    expect(selfTestPlan({ box: mac, lanes: macLanes, soakUsage: usage }).plan.every((r) => r.gpu === 'mac')).toBe(true);
  });
  it('catches or misses a plant from run.json, and a night with one miss is blind', () => {
    const row = { plant: 'frame-throw' };
    expect(evalPlant(row, { plantCaught: true, status: 'crash', warnings: [] }).caught).toBe(true);
    expect(evalPlant(row, { plantCaught: false, status: 'ok', warnings: [] }).caught).toBe(false);
    expect(evalPlant(row, null).detail).toMatch(/no run.json/);
    expect(evalPlant({ plant: 'throw' }, { plantCaught: null, warnings: [{ kind: 'diag-note' }] }).caught).toBe(true);
    expect(evalPlant({ plant: 'lose', mustNotBeFatal: true }, { status: 'warn', verdict: 'warn' }).caught).toBe(true);
    expect(evalPlant({ plant: 'lose', mustNotBeFatal: true }, { status: 'crash', verdict: 'red' }).caught).toBe(false);
    expect(selfTestVerdict([{ plant: 'a', caught: true }, { plant: 'b', caught: false }])).toMatchObject({ ok: false, missed: ['b'], blind: true });
    expect(selfTestVerdict([{ plant: 'a', caught: true }]).ok).toBe(true);
    const exp = selfTestVerdict([{ plant: 'throw', caught: true }, { plant: 'stuck', caught: false }]);
    expect(exp).toMatchObject({ ok: true, missed: [], experimentalMissed: ['stuck'] });
    expect(exp.note).toMatch(/stuck/);
    expect(selfTestVerdict([{ plant: 'stuck', caught: false }, { plant: 'leak', caught: false }])).toMatchObject({ ok: false, missed: ['leak'], experimentalMissed: ['stuck'] });
    expect(EXPERIMENTAL_PLANTS.has('stuck') && !EXPERIMENTAL_PLANTS.has('leak')).toBe(true);
    expect(RETRY_PLANTS.has('leak')).toBe(true);
  });
});

describe('soak update state and builds', () => {
  it('reads update-failed and picks the build to play', () => {
    expect(parseUpdateFailed(null)).toBeNull();
    expect(parseUpdateFailed('npm ci failed\nfallback=dist-prev\n')).toEqual({ reason: 'npm ci failed', fallback: 'dist-prev' });
    const has = (set) => (p) => set.some((d) => p.endsWith(`${d}/index.html`));
    expect(resolveBuilds({ root: '/r', exists: has(['dist', 'dist-ios']) })).toEqual({ web: 'dist', ios: 'dist-ios' });
    expect(resolveBuilds({ root: '/r', exists: has(['dist', 'dist-ios', 'dist-stub']) }).stub).toBeUndefined();
    expect(resolveBuilds({ root: '/r', exists: has(['dist', 'dist-stub']), stubReady: true }).stub).toBe('dist-stub');
    expect(resolveBuilds({ root: '/r', updateFailed: { fallback: 'dist-prev' }, exists: has(['dist', 'dist-prev']) })).toEqual({ web: 'dist-prev' });
    expect(resolveBuilds({ root: '/r', updateFailed: { fallback: 'dist-prev' }, exists: has([]) })).toEqual({});
  });
});

describe('soak hygiene', () => {
  const tmp = () => mkdtempSync(join(tmpdir(), 'soakhyg-'));
  const old = (p, daysAgo) => { const t = (Date.now() - daysAgo * 86400e3) / 1000; utimesSync(p, t, t); };
  it('names the night by the date 12 hours ago', () => {
    expect(nightKey(new Date(2026, 10, 28, 21, 30))).toBe('2026-11-28');
    expect(nightKey(new Date(2026, 10, 29, 2, 0))).toBe('2026-11-28');
    expect(nightKey(new Date(2026, 10, 29, 7, 59))).toBe('2026-11-28');
    expect(nightKey(new Date(2026, 10, 29, 13, 0))).toBe('2026-11-29');
  });
  it('rotates the log at the limit and keeps three', () => {
    const d = tmp(); const f = join(d, 'soak-night.log');
    writeFileSync(f, 'x'.repeat(100));
    expect(rotateLog(f, 1000, 3)).toBe(false);
    for (let i = 1; i <= 4; i++) { writeFileSync(f, `gen${i}${'x'.repeat(2000)}`); rotateLog(f, 1000, 3); }
    expect(existsSync(f)).toBe(false);
    expect(readdirSync(d).sort()).toEqual(['soak-night.log.1', 'soak-night.log.2', 'soak-night.log.3']);
    rmSync(d, { recursive: true });
  });
  it('removes only soak-chrome-* folders older than 24 h', () => {
    const d = tmp();
    for (const n of ['soak-chrome-old', 'soak-chrome-new', 'other-old']) mkdirSync(join(d, n));
    old(join(d, 'soak-chrome-old'), 2); old(join(d, 'other-old'), 5);
    expect(cleanChromeTmp(d)).toEqual(['soak-chrome-old']);
    expect(readdirSync(d).sort()).toEqual(['other-old', 'soak-chrome-new']);
    rmSync(d, { recursive: true });
  });
  const run = (out, name, { crash = false, bytes = 10, daysAgo = 0 } = {}) => {
    const dir = join(out, name); mkdirSync(dir, { recursive: true });
    writeFileSync(join(dir, 'run.json'), '{}'); writeFileSync(join(dir, 'end.png'), 'x'.repeat(bytes));
    if (crash) writeFileSync(join(dir, 'crash.json'), '{}');
    old(join(dir, 'run.json'), daysAgo);
    return dir;
  };
  it('caps soak-out by deleting the oldest clean runs first and never a crash folder', () => {
    const out = tmp();
    run(out, '2026-11-01T00-00-00-a', { bytes: 1000 });
    run(out, '2026-11-02T00-00-00-crash', { bytes: 1000, crash: true });
    run(out, '2026-11-03T00-00-00-b', { bytes: 1000 });
    run(out, '2026-11-04T00-00-00-c', { bytes: 1000 });
    const r = enforceCap(out, 2500);
    expect(r.deleted[0]).toBe('2026-11-01T00-00-00-a');
    expect(existsSync(join(out, '2026-11-02T00-00-00-crash'))).toBe(true);
    const tight = enforceCap(out, 10);
    expect(tight.deleted).not.toContain('2026-11-02T00-00-00-crash');
    expect(existsSync(join(out, '2026-11-02T00-00-00-crash'))).toBe(true);
    rmSync(out, { recursive: true });
  });
  it('drops end.png from clean runs after 3 nights, keeping crash folders whole', () => {
    const out = tmp();
    const a = run(out, 'a', { daysAgo: 4 }); const b = run(out, 'b', { daysAgo: 1 }); const c = run(out, 'c', { daysAgo: 5, crash: true });
    expect(dropEndPngs(out)).toBe(1);
    expect(existsSync(join(a, 'end.png'))).toBe(false);
    expect(existsSync(join(b, 'end.png'))).toBe(true);
    expect(existsSync(join(c, 'end.png'))).toBe(true);
    rmSync(out, { recursive: true });
  });
  it('calls the heartbeat stale only for a running night with an old file', () => {
    const now = Date.parse('2026-11-29T02:00:00Z');
    const hb = { state: 'running', endAt: '2026-11-29T07:40:00Z' };
    expect(heartbeatStale({ hb, mtimeMs: now - 3 * 60e3, now }).stale).toBe(false);
    expect(heartbeatStale({ hb, mtimeMs: now - 11 * 60e3, now }).stale).toBe(true);
    expect(heartbeatStale({ hb: { ...hb, state: 'finished' }, mtimeMs: now - 3600e3, now }).stale).toBe(false);
    expect(heartbeatStale({ hb: null, mtimeMs: 0, now }).stale).toBe(false);
    expect(heartbeatStale({ hb: { ...hb, endAt: '2026-11-29T00:00:00Z' }, mtimeMs: now - 3600e3, now }).stale).toBe(false);
  });
});

describe('soak power restore', () => {
  it('restores the real power-orig.txt lines: first token schema, second key, the rest the value', async () => {
    const { execFileSync } = await import('node:child_process');
    const { readFileSync, chmodSync } = await import('node:fs');
    const home = mkdtempSync(join(tmpdir(), 'soakpow-'));
    mkdirSync(join(home, 'soak')); mkdirSync(join(home, 'bin'));
    const lines = [
      'org.gnome.desktop.session idle-delay uint32 300', 'org.gnome.desktop.screensaver lock-enabled true', 'org.gnome.desktop.screensaver idle-activation-enabled true',
      "org.gnome.settings-daemon.plugins.power sleep-inactive-ac-type 'suspend'", 'org.gnome.settings-daemon.plugins.power sleep-inactive-ac-timeout 0',
    ];
    writeFileSync(join(home, 'soak', 'power-orig.txt'), `${lines.join('\n')}\n`);
    // a fake gsettings: set remembers, get echoes, every call is logged
    writeFileSync(join(home, 'bin', 'gsettings'), '#!/bin/sh\necho "$@" >> "$HOME/calls.log"\nif [ "$1" = set ]; then printf %s "$4" > "$HOME/v-$2-$3"; else cat "$HOME/v-$2-$3" 2>/dev/null || echo off; fi\n');
    chmodSync(join(home, 'bin', 'gsettings'), 0o755);
    const script = join(process.cwd(), 'scripts/soak/ops/linux/power-restore.sh');
    execFileSync('bash', [script], { env: { ...process.env, HOME: home, PATH: `${join(home, 'bin')}:${process.env.PATH}` } });
    const calls = readFileSync(join(home, 'calls.log'), 'utf8').split('\n').filter((l) => l.startsWith('set'));
    expect(calls).toEqual(lines.map((l) => `set ${l}`));
    expect(readFileSync(join(home, 'soak', 'power-restored.txt'), 'utf8')).toMatch(/restored from power-orig.txt \(5 keys, checked\)/);
    expect(existsSync(join(home, 'soak', 'power-orig.txt.restored'))).toBe(true);
    rmSync(home, { recursive: true });
  });
});

describe('per-box limits', () => {
  const gig = { name: 'pniessen-gigabyte', ...boxes['pniessen-gigabyte'] };
  const mini = { name: 'Macs-Mac-mini', ...boxes['Macs-Mac-mini'] };
  it('boxes.json sets the weak boxes and leaves the Dell and the Intel MacBook alone', () => {
    expect(boxLimits(gig)).toEqual({ maxThrottle: 1, evalTimeoutS: 45, bootEvalTimeoutS: 240, areaLoadWaitS: 60 });
    expect(boxLimits(mini)).toMatchObject({ maxThrottle: 2, evalTimeoutS: 35 });
    expect(boxes.P3630.limits).toBeUndefined();
    expect(boxes['Peters-MacBook-Pro-754'].limits).toBeUndefined();
    expect(boxLimits(dell)).toEqual({ maxThrottle: null, evalTimeoutS: null, bootEvalTimeoutS: null, areaLoadWaitS: null });
  });
  it('clampThrottle holds a throttle to the ceiling, and no ceiling changes nothing', () => {
    expect(clampThrottle(6, { maxThrottle: 1 })).toBe(1);
    expect(clampThrottle(4, { maxThrottle: 2 })).toBe(2);
    expect(clampThrottle(1, { maxThrottle: 2 })).toBe(1);
    expect(clampThrottle(6, boxLimits(dell))).toBe(6);
  });
  it('a night built with limits never exceeds maxThrottle and otherwise matches the unlimited night', () => {
    const lanes = adaptLanes(gig, {}).lanes;
    const base = buildNight({ box: gig.name, lanes, key: '2026-12-01-a', hours: 10, selfTestMinutes: 15 });
    for (const lim of [boxLimits(gig), boxLimits(mini)]) {
      const limited = buildNight({ box: gig.name, lanes, key: '2026-12-01-a', hours: 10, selfTestMinutes: 15, limits: lim });
      expect(limited.length).toBe(base.length);
      expect(Math.max(...limited.map((j) => j.throttle))).toBeLessThanOrEqual(lim.maxThrottle);
      expect(limited.map((j) => ({ ...j, throttle: 0 }))).toEqual(base.map((j) => ({ ...j, throttle: 0 })));
    }
    expect(Math.max(...base.map((j) => j.throttle))).toBeGreaterThan(1);
  });
  it('jobArgs clamps a saved job, and passes the box timeouts unless the operator gave one', () => {
    const job = { seed: 5, place: 'reef', cat: 'tabby', tv: 0, throttle: 4, couch: 0, hiddenTab: 0, gpu: 'intel', profile: 'desk', faults: [], places: ['reef'], build: 'web' };
    const a = jobArgs(job, { out: 'o', limits: boxLimits(gig) }, 4);
    expect(a[a.indexOf('--throttle') + 1]).toBe(1);
    expect(a[a.indexOf('--eval-timeout') + 1]).toBe(45);
    expect(a[a.indexOf('--boot-eval-timeout') + 1]).toBe(240);
    expect(a[a.indexOf('--area-load-wait') + 1]).toBe(60);
    const b = jobArgs(job, { out: 'o', limits: boxLimits(gig), evalTimeout: '90' }, 4);
    expect(b[b.indexOf('--eval-timeout') + 1]).toBe('90');
    const c = jobArgs(job, { out: 'o', limits: boxLimits(dell) }, 4);
    expect(c[c.indexOf('--throttle') + 1]).toBe(4);
    expect(c).not.toContain('--eval-timeout');
    expect(c).not.toContain('--area-load-wait');
  });
});
