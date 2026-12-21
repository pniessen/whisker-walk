import { describe, it, expect, afterEach, vi } from 'vitest';

// src/boot/sound.js starts the music2 chunk behind ?music2=1 or ?theme=1. A chunk that fails to load must be
// noted in the diagnostics, not left as an unhandled promise rejection.
afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.doUnmock('../src/music2live.js');
  vi.doUnmock('../src/diagnostics.js');
  vi.resetModules();
});

describe('the music2 chunk when it cannot load', () => {
  it('is noted with the audio kind, and nothing is left unhandled', async () => {
    vi.resetModules();
    const failure = new Error('chunk offline');
    const note = vi.fn();
    vi.doMock('../src/music2live.js', () => { throw failure; }); // a chunk that fails to fetch rejects its import
    vi.doMock('../src/diagnostics.js', () => ({ note }));
    vi.stubGlobal('location', { search: '?music2=1' });
    vi.stubGlobal('fetch', async () => ({ ok: false })); // the sample manifest is not what this test is about
    const unhandled = [];
    const onUnhandled = (reason) => unhandled.push(reason);
    process.on('unhandledRejection', onUnhandled);
    try {
      const { createSound } = await import('../src/boot/sound.js');
      const audio = {
        getContext: () => ({ decodeAudioData: async () => null, state: 'running' }),
        getMaster: () => ({ gain: { value: 1 } }),
        playBuffer: () => {},
        setVoiceHook: () => {},
      };
      createSound({ audio: /** @type {any} */ (audio) });
      // vitest wraps a throwing mock factory in its own Error (the original is its cause), so match on the kind and an Error.
      await vi.waitFor(() => expect(note).toHaveBeenCalledWith('audio', expect.any(Error)));
      expect(note.mock.calls[0][1].cause ?? note.mock.calls[0][1]).toBe(failure);
      await new Promise((r) => setTimeout(r, 0));
      expect(unhandled).toEqual([]);
    } finally {
      process.off('unhandledRejection', onUnhandled);
    }
  });

  it('is not even tried without the switch in the address', async () => {
    vi.resetModules();
    const note = vi.fn();
    const load = vi.fn(async () => { throw new Error('should not load'); });
    vi.doMock('../src/music2live.js', load);
    vi.doMock('../src/diagnostics.js', () => ({ note }));
    vi.stubGlobal('location', { search: '' });
    vi.stubGlobal('fetch', async () => ({ ok: false }));
    const { createSound } = await import('../src/boot/sound.js');
    const audio = {
      getContext: () => ({ decodeAudioData: async () => null, state: 'running' }),
      getMaster: () => ({ gain: { value: 1 } }),
      playBuffer: () => {},
      setVoiceHook: () => {},
    };
    createSound({ audio: /** @type {any} */ (audio) });
    await new Promise((r) => setTimeout(r, 0));
    expect(load).not.toHaveBeenCalled();
    expect(note).not.toHaveBeenCalled();
  });
});
