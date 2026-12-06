// The Long Dry, a seventh playthrough. Behind ?longdry=1: the pay waits for the story's lines; her tag follows her rank.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ measureText: 0, pointerLock: true });
const { createPlaceStory } = await import('../src/placestory/host.js');
const { refreshOwnTag, attachOwnTag } = await import('../src/game/owntag.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');

function rig() {
  const lines = [], paid = [];
  const log = createDiscoveryLog({ addPoints: (n) => paid.push(n) });
  const hud = { toast: (text, _p, opts) => lines.push(opts?.onShown) };
  const progression = { state: { placeStory: {} }, savePlaceStory: () => true };
  let h;
  const host = createPlaceStory({ start: (x) => { h = x; return {}; } }, {
    place: 'river', session: { cat: {} }, resumed: false, note: () => {}, walk: { progression, scene: { add() {} }, areaData: {}, ground: { y: () => 0 }, hud, log },
  });
  return { host, h, lines, paid };
}

describe('the points come with the last line, not before', () => {
  it('finish holds the pay until every queued line has been shown, and pays once', () => {
    const { h, lines, paid } = rig();
    h.say('a'); h.say('b'); h.say('c');
    expect(h.finish('done')).toBe(true);
    expect(paid).toEqual([]);
    lines[0](); lines[1]();
    expect(paid).toEqual([]);
    lines[2]();
    expect(paid.length).toBe(1);
    lines[2]();
    expect(paid.length).toBe(1);
  });
  it('pays at once with nothing queued', () => {
    const { h, paid } = rig();
    h.part(1, 'part');
    expect(paid.length).toBe(1);
  });
  it('never loses the pay when the walk ends with lines still queued', () => {
    const { host, h, paid } = rig();
    h.say('a'); h.say('b');
    h.finish('done');
    expect(paid).toEqual([]);
    host.dispose();
    expect(paid.length).toBe(1);
  });
});

describe('her name tag follows her rank', () => {
  it('is rebuilt in place with the new role line', () => {
    const look = { coat: 'ginger', marks: 'white', pattern: 'tabby', fur: 'short', eyes: 'green', size: 'medium' };
    const state = { customCats: [{ id: 'mine1', name: 'Pickles', personality: 'keenNose', look }], equipped: { custom: 'mine1' }, walks: { park: 1 }, catRanks: {} };
    const cat = new THREE.Group();
    const first = attachOwnTag(cat, state);
    if (!first) return; // (no canvas here)
    const before = first.userData.sub;
    state.catRanks = { mine1: 2 };
    const next = refreshOwnTag(cat, state);
    expect(next).not.toBe(first);
    expect(cat.userData.ownTag).toBe(next);
    expect(next.userData.sub).not.toBe(before);
  });
});
