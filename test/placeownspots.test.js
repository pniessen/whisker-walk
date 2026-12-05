import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// A place may bring its own holiday decor spots and its own yard strays (the private family house uses both; docs/family-private.md):
// the decor draws them with the same pieces, steady (not lit by sparks), and the house engine hands a plan's stray homes to the walk.
stubCanvasDocument();
const decor = await import('../src/world/holidaydecor.js');
decor.bind(decor.NEEDS.map((k) => THREE[k]));

const OWN = Object.freeze({
  trees: [{ x: 1, y: 2.8, z: 1, s: 0.8 }],
  stockings: [{ x: 2, y: 3.9, z: 1, yaw: Math.PI / 2 }],
  wreaths: [{ x: 3, y: 1.8, z: 4, yaw: 0 }],
  menorahs: [{ x: 4, y: 1.6, z: 4, yaw: 0, s: 0.6 }],
  strings: [{ points: [[0, 3.8, 5], [6, 3.8, 5]], n: 5 }],
});

describe('a place with its own decor spots', () => {
  it('draws its tree, stockings, wreath, menorah and string, each at its own height', () => {
    const parts = decor.partsFor('someplace', { christmas: true, hanukkah: true, night: 3, mixed: true, toys: true }, { own: OWN });
    expect(parts).toBeTruthy();
    const kinds = parts.items.map((i) => i.kind);
    for (const k of ['tree', 'stocking', 'wreath', 'menorah', 'string']) expect(kinds, k).toContain(k);
    expect(parts.items.find((i) => i.kind === 'tree').y).toBe(2.8);
    expect(parts.items.find((i) => i.kind === 'menorah').y).toBe(1.6);
    expect(Object.keys(parts.tags)).toEqual([]); // steady: no bulb waits on a lit third
  });

  it('keeps to the holidays: no tree or wreath without Christmas, no menorah without Hanukkah, the strings always', () => {
    const han = decor.partsFor('someplace', { christmas: false, hanukkah: true, night: 2 }, { own: OWN }).items.map((i) => i.kind);
    expect(han).toContain('menorah'); expect(han).not.toContain('tree'); expect(han).not.toContain('wreath'); expect(han).toContain('string');
    const xmas = decor.partsFor('someplace', { christmas: true, hanukkah: false }, { own: OWN }).items.map((i) => i.kind);
    expect(xmas).toContain('tree'); expect(xmas).not.toContain('menorah');
  });

  it('dresses only when the place brings spots (an unknown place with none has nothing)', () => {
    expect(decor.partsFor('someplace', { christmas: true }, {})).toBe(null);
  });
});

describe('a house plan\'s yard strays', () => {
  it('reach the walk as its homes and cap; the Old House still has none', async () => {
    vi.stubGlobal('document', { createElement: () => ({ getContext: () => null }) });
    await (await import('../src/world/housestages.js')).loadHouseStages(); // the stages the area loader loads with the house
    const H = await import('../src/world/house.js');
    const old = H.build(new THREE.Scene());
    expect(old.strays).toBe(false);
    expect(old.strayCap).toBe(0);
    const { FAMILY_PLACEHOLDER_PLAN } = await import('../src/family/placeholderplan.js');
    const homes = [{ x: 0, z: 6, roam: 1, onlyOn: [{ minX: -1, maxX: 1, minZ: 5, maxZ: 7 }] }];
    const fam = H.build(new THREE.Scene(), { plan: { ...FAMILY_PLACEHOLDER_PLAN, strayHomes: homes } });
    expect(fam.strays).toBe(true);
    expect(fam.strayCap).toBe(1);
    expect(fam.strayHomes).toEqual(homes);
  });
});
