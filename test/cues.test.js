// The cue language's palette and builders (src/cues.js, src/cuemarks.js): the flag, the Pillar's fade, the Call rings, disposal. (Twinkle and the paw trail draw a canvas: pictures cover them.)
import './helpers/jobtools.js';
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Scene } from 'three';
import { cuesOn, setCuesForced, CUE, cueCss } from '../src/cues.js';
import { pillar, callRings, burst } from '../src/cuesigns.js';
import { createCueCollectibles } from '../src/cuecollectibles.js';
import { openStep } from '../src/cueladder.js';
import { buildRings } from '../src/jobs/fx.js';

afterEach(() => { setCuesForced(null); delete globalThis.document; delete globalThis.matchMedia; });

// the device's own "reduce motion" setting, as the browser reports it
const osReduce = (on) => { globalThis.matchMedia = (q) => ({ matches: on && q === '(prefers-reduced-motion: reduce)' }); };
// a canvas that draws nothing: the Twinkle's texture
const noCanvas = () => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = { createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) };
};

describe('the flag', () => {
  it('is on by default, and ?cues=0 turns it off (?cues=1 is harmless)', () => {
    const search = (q) => vi.stubGlobal('location', { search: q });
    search('');
    expect(cuesOn()).toBe(true);
    search('?cues=1');
    expect(cuesOn()).toBe(true);
    search('?cues=0');
    expect(cuesOn()).toBe(false);
    vi.unstubAllGlobals();
  });
  it('a forced value wins over the address', () => {
    setCuesForced(false);
    expect(cuesOn()).toBe(false);
    setCuesForced(true);
    expect(cuesOn()).toBe(true);
  });
  it('the palette is four colours, and cueCss spells one', () => {
    expect(Object.keys(CUE).sort()).toEqual(['call', 'go', 'take', 'trail']);
    expect(cueCss(CUE.take)).toMatch(/^#[0-9a-f]{6}$/);
  });
});

describe('Pillar', () => {
  it('fades as she gets close and is gone at her feet', () => {
    const p = pillar({ x: 0, z: 0 });
    const op = (cat) => { p.update(0.1, cat); return p.obj.children[0].material.opacity; };
    const far = op({ x: 30, z: 0 }), mid = op({ x: 8, z: 0 });
    expect(far).toBeGreaterThan(mid);
    expect(mid).toBeGreaterThan(0);
    op({ x: 1, z: 0 });
    expect(p.obj.visible).toBe(false);
    p.dispose();
  });
  it('shares its geometry between pillars and frees its own materials', () => {
    const scene = new Scene();
    const a = pillar({ x: 0, z: 0 }), b = pillar({ x: 5, z: 5 });
    scene.add(a.obj); scene.add(b.obj);
    expect(a.obj.children[0].geometry).toBe(b.obj.children[0].geometry);
    expect(a.obj.children[0].material).not.toBe(b.obj.children[0].material);
    a.dispose();
    expect(scene.children).toEqual([b.obj]);
    b.dispose();
  });
});

describe('Call rings', () => {
  it('follow the caller, hide when there is none, and hold still under reduced motion', () => {
    let at = { x: 1, y: 0, z: 2 };
    const r = callRings(() => at);
    r.update(0.5);
    expect(r.obj.position.x).toBe(1);
    at = null; r.update(0.1);
    expect(r.obj.visible).toBe(false);
    r.dispose();
    const still = callRings(() => ({ x: 0, z: 0 }), { reduced: true });
    const s0 = still.obj.children.map((m) => m.scale.x);
    still.update(3);
    expect(still.obj.children.map((m) => m.scale.x)).toEqual(s0);
    still.dispose();
  });
});

// walk.js hands the cue marks the in-game switch alone; the marks themselves add the device's setting.
describe('the device\'s reduce-motion setting', () => {
  const marks = (inGame) => {
    noCanvas(); setCuesForced(true);
    const session = { cat: { position: { x: 0, y: 0, z: 0 } }, reducedMotion: inGame, goldMice: { list: [{ id: 'a', x: 1, z: 2, worldY: 0 }] }, cuePin: null };
    const scene = new Scene();
    const takes = createCueCollectibles(session, scene, { reducedMotion: inGame });
    takes.update(0);
    const star = scene.getObjectByName('cue:twinkle');
    const sizes = [0.4, 0.9].map((dt) => { takes.update(dt); return star.scale.x; });
    const step = openStep({ kind: 'job', target: { x: 9, z: 9 }, session });
    const rings = callRings(() => ({ x: 0, z: 0 }), { reduced: inGame });
    const spread = () => rings.obj.children.map((m) => m.scale.x);
    const r0 = spread(); rings.update(1);
    const party = burst({ x: 0, z: 0 }, { reduced: inGame });
    const bit = () => party.obj.children[0].position.x;
    const b0 = bit(); party.update(0.5);
    const out = { pinStill: session.cuePin.still, starStill: sizes[0] === sizes[1], ringsStill: spread().every((v, i) => v === r0[i]), burstStill: bit() === b0 };
    step.close(); takes.dispose(); rings.dispose(); party.dispose();
    return out;
  };
  const still = { pinStill: true, starStill: true, ringsStill: true, burstStill: true };
  const moving = { pinStill: false, starStill: false, ringsStill: false, burstStill: false };

  it('holds every cue mark still with the in-game switch off', () => { osReduce(true); expect(marks(false)).toEqual(still); });
  it('with both off the marks move as before', () => { osReduce(false); expect(marks(false)).toEqual(moving); });
  it('the in-game switch alone still holds them', () => { osReduce(false); expect(marks(true)).toEqual(still); });

  it('a job\'s spreading rings hold still too', () => {
    setCuesForced(true);
    const run = () => {
      const scene = new Scene(), rings = buildRings(scene, () => ({ x: 0, z: 0 }));
      rings.update(0.1);
      const ring = scene.children.find((m) => m.visible), s0 = ring.scale.x;
      rings.update(0.4);
      const held = ring.scale.x === s0;
      rings.dispose();
      return held;
    };
    osReduce(true); expect(run()).toBe(true);
    osReduce(false); expect(run()).toBe(false);
  });
});
