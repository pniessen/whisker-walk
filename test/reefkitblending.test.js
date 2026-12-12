// Soak finding 2026-11-28: the Reef hands its lazy stages a kit of three (reefparts.js T3); it lacked AdditiveBlending, so the Sealab show's glow materials were
// built with `blending: undefined` and three logged "THREE.Material: parameter 'blending' has value of undefined." once per run.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { T3, mergeGeometries } from '../src/world/reefparts.js';
import { useKit } from '../src/world/reeflabparts.js';
import { createShowDraw } from '../src/world/reeflabshowdraw.js';

describe('the Reef kit', () => {
  it('carries the blend constant the Sealab show draws with', () => {
    expect(T3.AdditiveBlending).toBe(THREE.AdditiveBlending);
  });
  it('builds the Sealab show with no three warning', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      useKit({ THREE: T3, mergeGeometries });
      const scene = new THREE.Scene();
      createShowDraw({ scene, reefY: () => 0, lowTier: true });
      const msgs = warn.mock.calls.map((c) => String(c[0]));
      expect(msgs.filter((m) => /has value of undefined/.test(m))).toEqual([]);
    } finally { warn.mockRestore(); }
  });
});
