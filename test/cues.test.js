// The cue language's palette and builders (src/cues.js, src/cuemarks.js): the flag, the Pillar's fade, the Call rings, disposal. (Twinkle and the paw trail draw a canvas: pictures cover them.)
import { describe, it, expect, afterEach, vi } from 'vitest';
import { Scene } from 'three';
import { cuesOn, setCuesForced, CUE, cueCss } from '../src/cues.js';
import { pillar, callRings } from '../src/cuemarks.js';

afterEach(() => setCuesForced(null));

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
