// The perf readout loads only when switched on (start-up diet 3); the stub keeps main.js's four calls harmless before that.
import { describe, it, expect, vi } from 'vitest';
import { createLazyPerfHud } from '../src/ui/perfhudlazy.js';
import { readSource } from './helpers/readsrc.js';

const flush = () => new Promise((r) => setTimeout(r, 0));
const fakeHud = () => ({ setEnabled: vi.fn(), frameStart: vi.fn(), frameEnd: vi.fn(), showDiagnostics: vi.fn(), enabled: false });

describe('createLazyPerfHud', () => {
  it('loads nothing while the readout is off, and every call is harmless', async () => {
    const load = vi.fn();
    const hud = createLazyPerfHud(/** @type {any} */ ({}), load);
    hud.setEnabled(false); hud.frameStart(1, null); hud.frameEnd(null, 2); hud.showDiagnostics();
    expect(hud.enabled).toBe(false);
    await flush();
    expect(load).not.toHaveBeenCalled();
  });

  it('loads once when switched on, enables the real readout and passes calls on', async () => {
    const real = fakeHud();
    const create = vi.fn(() => real);
    const load = vi.fn(async () => ({ createPerfHud: create }));
    const opts = /** @type {any} */ ({ build: 'x' });
    const hud = createLazyPerfHud(opts, /** @type {any} */ (load));
    hud.setEnabled(true); hud.setEnabled(true);
    await flush();
    expect(load).toHaveBeenCalledTimes(1);
    expect(create).toHaveBeenCalledWith(opts);
    expect(real.setEnabled).toHaveBeenLastCalledWith(true);
    hud.frameStart(5, null); hud.frameEnd(null, 6); hud.showDiagnostics(); hud.setEnabled(false);
    expect(real.frameStart).toHaveBeenCalledWith(5, null);
    expect(real.frameEnd).toHaveBeenCalledWith(null, 6);
    expect(real.showDiagnostics).toHaveBeenCalled();
    expect(real.setEnabled).toHaveBeenLastCalledWith(false);
  });

  it('is switched off again if that is the last word before the chunk arrives', async () => {
    const real = fakeHud();
    const hud = createLazyPerfHud(/** @type {any} */ ({}), /** @type {any} */ (async () => ({ createPerfHud: () => real })));
    hud.setEnabled(true); hud.setEnabled(false);
    await flush();
    expect(real.setEnabled).toHaveBeenLastCalledWith(false);
  });

  it('tries again after a failed fetch', async () => {
    const load = vi.fn().mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ createPerfHud: () => fakeHud() });
    const hud = createLazyPerfHud(/** @type {any} */ ({}), /** @type {any} */ (load));
    hud.setEnabled(true); await flush();
    hud.setEnabled(true); await flush();
    expect(load).toHaveBeenCalledTimes(2);
  });

  it('never imports perfhud.js statically (source check)', () => {
    expect(readSource('src/ui/perfhudlazy.js')).not.toMatch(/^import .*perfhud\.js/m);
    expect(readSource('src/main.js')).not.toMatch(/from '\.\/ui\/perfhud\.js'/);
  });
});
