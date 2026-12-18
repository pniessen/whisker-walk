// A cue-tier chunk (src/cuetier.js) that does not download (code review 2026-12-17, finding 3): the marks' import is caught, the failure is
// noted, no unhandled rejection is raised, and every mark keeps its default tier (the limits still decide which show).
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { PerspectiveCamera, Scene } from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// (a plain synchronous throw, as in cuegoalfallback.test.js)
vi.mock('../src/cuetier.js', () => { throw new Error('offline'); });
stubCanvasDocument();

const { setCuesForced } = await import('../src/cues.js');
const { twinkle, limitMarks } = await import('../src/cuemarks.js');
const { diagnostics } = await import('../src/diagnostics.js');

beforeEach(() => { setCuesForced(true); diagnostics.clear(); });
afterEach(() => setCuesForced(null));

describe('cue-tier chunk that fails to load', () => {
  it('is noted, raises no unhandled rejection, and the marks keep their default tier', async () => {
    const unhandled = vi.fn(); process.on('unhandledRejection', unhandled);
    try {
      const scene = new Scene(), camera = new PerspectiveCamera(60, 1.6, 0.1, 300);
      camera.position.set(0, 2.5, 5); camera.lookAt(0, 0.5, -3);
      const near = twinkle({ x: 0, z: -2 }), far = twinkle({ x: 0, z: -6 });
      scene.add(near.obj); scene.add(far.obj);
      near.update(0, { x: 0, z: 0 }); far.update(0, { x: 0, z: 0 }); // the cat at the origin, as the limits measure from
      scene.updateMatrixWorld(); camera.updateMatrixWorld();

      expect(() => limitMarks(scene, camera)).not.toThrow();
      await vi.dynamicImportSettled();
      await new Promise((r) => setTimeout(r, 0));
      expect(() => limitMarks(scene, camera)).not.toThrow();
      await new Promise((r) => setTimeout(r, 0));

      expect(unhandled).not.toHaveBeenCalled();
      expect(diagnostics.entries().filter((e) => e.kind === 'area').length).toBeGreaterThan(0);
      // the default: no tier was decided, so both nearby stars show as the limits alone have them
      expect(near.obj.material.visible).toBe(true);
      expect(far.obj.material.visible).toBe(true);
      near.dispose(); far.dispose();
    } finally { process.off('unhandledRejection', unhandled); }
  });
});
