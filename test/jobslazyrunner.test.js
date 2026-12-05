// The job runner (src/jobs/live.js and what it alone uses) is a later chunk than the jobs core: places/registry.js loadPlace fetches it with the
// place's recipes and resolves true only once it is in, so no job is ever dealt before the code that runs it.
import './helpers/jobtools.js';
import { describe, it, expect, vi } from 'vitest';
import { readSource } from './helpers/readsrc.js';

const FINISHED = { saved: { done: true, id: 'docks-key' }, scene: null }; // a finished job's stand-in needs no DOM and no scene: proof the real runner answered
const loaders = () => ({ fakeland: async () => ({ RECIPES: [Object.freeze({ id: 'fake-a', place: 'fakeland', steps: [] })] }) });

describe('the job runner is fetched before any job can be dealt', () => {
  it('the jobs core has no static path to live.js', () => {
    for (const f of ['index.js', 'notice.js', 'places/registry.js']) expect(readSource(`src/jobs/${f}`), f).not.toMatch(/^\s*(import|export)\b[^(;]*?['"](\.\.\/|\.\/)live\.js['"]/m);
  });

  it('no place chunk imports the runner (its bytes would count against every place)', async () => {
    const { readdirSync, readFileSync } = await import('node:fs');
    const dir = new URL('../src/jobs/places/', import.meta.url);
    for (const f of readdirSync(dir).filter((n) => n !== 'registry.js')) expect(readFileSync(new URL(f, dir), 'utf8'), f).not.toMatch(/from\s+['"]\.\.\/live\.js['"]/);
  });

  it('once loadPlace says yes, the core starts jobs with the real runner', async () => {
    vi.resetModules();
    const core = await import('../src/jobs/index.js');
    expect(core.startJob(FINISHED)).toBeNull(); // nothing fetched yet
    expect(await core.loadPlace('fakeland', loaders())).toBe(true);
    expect(core.startJob(FINISHED)).toMatchObject({ done: true, over: true });
  });

  it('endings registered through the core are the runner\'s own', async () => {
    vi.resetModules();
    const core = await import('../src/jobs/index.js');
    const live = await import('../src/jobs/live.js');
    const ending = () => null;
    core.registerEnding('lazy-proof', ending);
    expect(live.ENDINGS['lazy-proof']).toBe(ending);
  });

  it('a runner that cannot be fetched is a failed place: no job, and a later try may succeed', async () => {
    vi.resetModules();
    vi.doMock('../src/jobs/live.js', () => { throw new Error('Failed to fetch dynamically imported module'); });
    try {
      const core = await import('../src/jobs/index.js');
      await expect(core.loadPlace('fakeland', loaders())).resolves.toBe(false);
      expect(core.planJob('fakeland', { visits: 0, search: '' })).toBeNull();
      expect(core.startJob(FINISHED)).toBeNull();
    } finally { vi.doUnmock('../src/jobs/live.js'); vi.resetModules(); }
  });
});
