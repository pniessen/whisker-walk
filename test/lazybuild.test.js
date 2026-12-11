import { describe, it, expect, beforeAll } from 'vitest';
import { readFileSync } from 'node:fs';
import { realBuild } from './helpers/realbuild.js';
import { AREA_ENTRY_MODULES } from '../src/world/areas.js';
import { startupFiles, areaDownloads, lazyProblems, areaSizeProblems, sizeProblem, STAGED_AREAS, stageEntryModules, stagedAreaDownloads, JOBS_ENTRY_MODULES, JOBS_GZIP_CEILING_KB, JOBS_PLACE_GZIP_CEILING_KB, jobsPlaceDownloads, JOBS_CUES_ENTRY_MODULES, JOBS_CUES_GZIP_CEILING_KB, JOBS_RUN_ENTRY_MODULES, JOBS_RUN_GZIP_CEILING_KB, JOBS_SCENE_ENTRY_MODULES, JOBS_SCENE_GZIP_CEILING_KB } from '../scripts/buildjson.mjs';

let b;
beforeAll(async () => { b = await realBuild('production'); }, 600_000);

describe('the real website build is split into start-up and places', () => {
  it('no place is pulled into start-up, and every place is a dynamic chunk', () => {
    expect(lazyProblems(b.manifest)).toEqual([]);
  });

  it('start-up passes the ceiling and is far below every chunk together', () => {
    const start = startupFiles(b.manifest);
    const startKb = start.reduce((n, f) => n + b.gz(f), 0);
    const allKb = b.chunks.reduce((n, c) => n + b.gz(c.fileName), 0);
    expect(sizeProblem(startKb)).toBeNull();
    expect(allKb - startKb).toBeGreaterThanOrEqual(150_000);
  });

  it('every place downloads under its ceiling', () => {
    const dl = areaDownloads(b.manifest);
    expect(Object.keys(dl).sort()).toEqual(Object.keys(AREA_ENTRY_MODULES).sort());
    const kb = Object.fromEntries(Object.entries(dl).map(([id, fs]) => [id, fs.reduce((n, f) => n + b.gz(f), 0) / 1000]));
    expect(areaSizeProblems(kb)).toEqual([]);
  });

  it('the Fair, the Farm and the Neighborhood do not download the Park for its lawn mottle', () => {
    const park = b.manifest['src/world/park.js'].file;
    const dl = areaDownloads(b.manifest);
    for (const id of ['fair', 'farm', 'neighborhood']) expect(dl[id], id).not.toContain(park);
    expect(dl.park).toContain(park);
  });

  it('the place-jobs chunk is lazy, out of start-up, under its ceiling', () => {
    expect(JOBS_ENTRY_MODULES).toEqual({ jobs: ['src/jobs/index.js'] });
    expect(lazyProblems(b.manifest, JOBS_ENTRY_MODULES)).toEqual([]);
    const c = b.manifest['src/jobs/index.js'];
    expect(c?.isDynamicEntry).toBe(true);
    expect(startupFiles(b.manifest)).not.toContain(c.file);
    const kb = (areaDownloads(b.manifest, JOBS_ENTRY_MODULES).jobs ?? []).reduce((n, f) => n + b.gz(f), 0) / 1000;
    expect(kb).toBeLessThanOrEqual(JOBS_GZIP_CEILING_KB);
  });

  it('the second set of job cues is its own lazy chunk, apart from the core, under its ceiling', () => {
    expect(JOBS_CUES_ENTRY_MODULES).toEqual({ jobscues: ['src/jobs/showcues.js'] });
    expect(lazyProblems(b.manifest, JOBS_CUES_ENTRY_MODULES)).toEqual([]);
    const c = b.manifest['src/jobs/showcues.js'];
    expect(c?.isDynamicEntry).toBe(true);
    expect(c.file).not.toBe(b.manifest['src/jobs/index.js'].file);
    expect(startupFiles(b.manifest)).not.toContain(c.file);
    const core = new Set(areaDownloads(b.manifest, JOBS_ENTRY_MODULES).jobs ?? []);
    const kb = (areaDownloads(b.manifest, JOBS_CUES_ENTRY_MODULES).jobscues ?? []).filter((f) => !core.has(f)).reduce((n, f) => n + b.gz(f), 0) / 1000;
    expect(kb).toBeLessThanOrEqual(JOBS_CUES_GZIP_CEILING_KB);
  });

  it('the job runner is its own lazy chunk, apart from the core and every place, under its ceiling', () => {
    expect(JOBS_RUN_ENTRY_MODULES).toEqual({ jobsrun: ['src/jobs/live.js'] });
    expect(lazyProblems(b.manifest, JOBS_RUN_ENTRY_MODULES)).toEqual([]);
    const c = b.manifest['src/jobs/live.js'];
    expect(c?.isDynamicEntry).toBe(true);
    expect(startupFiles(b.manifest)).not.toContain(c.file);
    const core = new Set(areaDownloads(b.manifest, JOBS_ENTRY_MODULES).jobs ?? []);
    expect(core.has(c.file)).toBe(false);
    for (const [p, fs] of Object.entries(jobsPlaceDownloads(b.manifest))) expect(fs, p).not.toContain(c.file);
    const kb = (areaDownloads(b.manifest, JOBS_RUN_ENTRY_MODULES).jobsrun ?? []).filter((f) => !core.has(f)).reduce((n, f) => n + b.gz(f), 0) / 1000;
    expect(kb).toBeLessThanOrEqual(JOBS_RUN_GZIP_CEILING_KB);
  });

  it('the finish scene is its own lazy chunk, in no place\'s download, under its ceiling', () => {
    expect(lazyProblems(b.manifest, JOBS_SCENE_ENTRY_MODULES)).toEqual([]);
    const c = b.manifest['src/jobs/scenekit.js'];
    expect(c?.isDynamicEntry).toBe(true);
    expect(startupFiles(b.manifest)).not.toContain(c.file);
    for (const [p, fs] of Object.entries(jobsPlaceDownloads(b.manifest))) expect(fs, p).not.toContain(c.file);
    const core = new Set(areaDownloads(b.manifest, JOBS_ENTRY_MODULES).jobs ?? []);
    const kb = (areaDownloads(b.manifest, JOBS_SCENE_ENTRY_MODULES).jobsscene ?? []).filter((f) => !core.has(f)).reduce((n, f) => n + b.gz(f), 0) / 1000;
    expect(kb).toBeLessThanOrEqual(JOBS_SCENE_GZIP_CEILING_KB);
  });

  it('each jobs place is its own dynamic chunk, apart from the jobs core', () => {
    const core = b.manifest['src/jobs/index.js'];
    const files = new Set();
    for (const id of ['docks', 'reef', 'woods']) {
      const e = b.manifest[`src/jobs/places/${id}.js`];
      expect(e?.isDynamicEntry, id).toBe(true);
      expect(e.file, id).not.toBe(core.file);
      expect(startupFiles(b.manifest), id).not.toContain(e.file);
      expect(core.imports ?? [], id).not.toContain(`src/jobs/places/${id}.js`);
      files.add(e.file);
    }
    expect(files.size).toBe(3);
    const dl = jobsPlaceDownloads(b.manifest);
    for (const id of ['docks', 'reef', 'woods']) expect(dl[id].reduce((n, f) => n + b.gz(f), 0) / 1000, id).toBeLessThanOrEqual(JOBS_PLACE_GZIP_CEILING_KB);
  });

  it('the people figure is in place chunks only, never in start-up', () => {
    const start = new Set(startupFiles(b.manifest));
    const own = Object.entries(b.manifest).filter(([k]) => k.startsWith('src/people/'));
    expect(own.length).toBeGreaterThan(0);
    for (const [, e] of own) expect(start.has(e.file), e.file).toBe(false);
    const dl = areaDownloads(b.manifest);
    for (const id of ['neighborhood', 'park', 'docks', 'seaside', 'fair']) {
      expect(own.some(([, e]) => dl[id].includes(e.file)), id).toBe(true);
    }
  });

  it('the Treehouse download has no people figure; only the jobs layer fetches it (a dynamic import), so a walk without ?jobs=1 never does', () => {
    const people = b.manifest['src/people/index.js'];
    expect(people).toBeTruthy();
    expect(areaDownloads(b.manifest).treehouse, 'the Treehouse area').not.toContain(people.file);
    // the jobs layer (its core and the shared chunk the registry sits in) loads it on demand: a dynamic import from a chunk that is not start-up
    const start = new Set(startupFiles(b.manifest));
    const loaders = Object.entries(b.manifest).filter(([k, e]) => k !== 'index.html' && (e.dynamicImports ?? []).includes('src/people/index.js'));
    expect(loaders.length, 'the jobs layer fetches the figure itself').toBeGreaterThan(0);
    for (const [, e] of loaders) expect(start.has(e.file), e.file).toBe(false);
    expect(loaders.every(([, e]) => !areaDownloads(b.manifest).treehouse.includes(e.file))).toBe(true);
    expect(startupFiles(b.manifest)).not.toContain(people.file);
  });

  it('precache.json lists every emitted file under assets/, except the soak seam chunk', () => {
    const p = b.files.get('precache.json');
    expect(p).toBeTruthy();
    const { files, build } = JSON.parse(String(p.source));
    const emitted = [...b.files.keys()].filter((n) => n.startsWith('assets/') && !/^assets\/soakseam-/.test(n)).sort();
    expect(files).toEqual(emitted);
    expect(build).toMatch(/^[0-9a-f]{12}$/);
  });

  it('the shipped sw.js carries the build id from precache.json, and is otherwise public/sw.js', () => {
    const { build } = JSON.parse(String(b.files.get('precache.json').source));
    const sw = b.files.get('sw.js');
    expect(sw, 'sw.js is emitted by the build').toBeTruthy();
    const text = String(sw.source);
    expect(text).toContain(build);
    expect(text.endsWith(readFileSync(new URL('../public/sw.js', import.meta.url), 'utf8'))).toBe(true);
  });
});

describe('every staged place is a landing chunk plus lazy stage chunks (STAGED_AREAS)', () => {
  for (const area of STAGED_AREAS) {
    it(`${area.id}: stage A and each later stage are under their ceiling, all together under the total, each stage lazy and out of start-up`, () => {
      expect(lazyProblems(b.manifest, stageEntryModules(area))).toEqual([]);
      const dl = stagedAreaDownloads(b.manifest, area);
      const kb = Object.fromEntries(Object.entries(dl).map(([id, fs]) => [id, fs.reduce((n, f) => n + b.gz(f), 0) / 1000]));
      for (const id of [area.id, ...area.stages.map(([name]) => name)]) {
        expect(dl[id].length, id).toBeGreaterThan(0);
        expect(kb[id], id).toBeLessThanOrEqual(area.stageCeiling);
      }
      expect(kb.total).toBeLessThanOrEqual(area.totalCeiling);
      expect(startupFiles(b.manifest).some((f) => f.includes(`${area.id}stage`))).toBe(false);
    });
  }

  it('the Moon landing alone stays at 64.98 kB or less (the empty station slot must not grow it)', () => {
    const area = STAGED_AREAS.find((a) => a.id === 'moon');
    const kb = stagedAreaDownloads(b.manifest, area).moon.reduce((n, f) => n + b.gz(f), 0) / 1000;
    expect(kb).toBeLessThanOrEqual(64.98); // 64.98 kB before X0's seams
  });

  it('start-up is within the recorded figure', () => {
    const startKb = startupFiles(b.manifest).reduce((n, f) => n + b.gz(f), 0) / 1000;
    const { kb: pinnedKb, slack } = JSON.parse(readFileSync(new URL('./fixtures/startup-kb.json', import.meta.url), 'utf8'));
    expect(startKb).toBeLessThanOrEqual(pinnedKb + slack); // the figure lives in test/fixtures/startup-kb.json (history in its "history" key); re-record with scripts/recordstartup.mjs
  });
});
