// The jobs chunk is imported by the walk BEFORE it hands the chunk its tools (useJobTools), so merely loading it must not touch them.
// (No './helpers/jobtools.js' here on purpose: that installs the tools first, which hid a top-level `new THREE.Vector3()` from every other test.)
import { describe, it, expect } from 'vitest';

describe('the jobs chunk loads before its tools are injected', () => {
  it('importing src/jobs/index.js throws nothing; the tools are used only once injected', async () => {
    const m = await import('../src/jobs/index.js');
    expect(m.startJob).toBeTypeOf('function');
    expect(m.planJob).toBeTypeOf('function');
    expect(m.registerActor).toBeTypeOf('function');
    expect(m.registerStepFx).toBeTypeOf('function');
  });
});
