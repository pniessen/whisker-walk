import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

// Polish-water Task 2: the water's looks are option values and handle fields,
// never new objects. Every THREE Object3D/geometry/material draws four
// Math.random() numbers for its uuid, and the flat trace seeds Math.random
// before each build, so an area build that makes (or drops) one object moves
// the critters after it. The per-area draw counts below were measured on the
// code before this task and must stay equal.

stubCanvasDocument({ measureText: 10, pointerLock: true });

const { createWater, waterRamp } = await import('../src/render/water.js');
const WORLDS = {
  neighborhood: await import('../src/world/neighborhood.js'),
  park: await import('../src/world/park.js'),
  woods: await import('../src/world/woods.js'),
  moor: await import('../src/world/moor.js'),
  river: await import('../src/world/river.js'),
  pines: await import('../src/world/pines.js'),
  seaside: await import('../src/world/seaside.js'),
  docks: await import('../src/world/docks.js'),
  gorge: await import('../src/world/gorge.js'),
  farm: await import('../src/world/farm.js'),
  fair: await import('../src/world/fair.js'),
  roofs: await import('../src/world/roofs.js'),
};
const { mulberry32 } = await import('../src/rng.js');
const { buildCat } = await import('../src/cat/model.js');
const { createContactShadows } = await import('../src/render/contactshadows.js');

// Built in the flat trace's order: shared geometries and materials are cached
// across builds, so a count depends on what was built before it. The Gorge is
// 5108: 5120 + 12 from gorge-rock (edge stones, boulders, strata) - 24 from
// polish-camps (the Gorge camp builds its parts under withLocalUuids). Then
// 4488: polish-gorgesky's crystal clusters replaced builder.caveCrystals,
// whose per-crystal geometries, merged geometry, material, mesh and group
// took 155 uuids (620 draws) on the real Math.random across the three caves,
// with one mesh per cave built under the cave room's withLocalUuids. The Gorge is not in the flat trace,
// so nothing else moved.
// polish-gorge7 builds the scree bed under local uuids, so its stones no longer draw (4488 → 2020).
// gorge-highlands: 2020 → 1804 (-216): the fallen pine lies across the near pine at (-13.3, -25.3), so that one pine is no longer
// built (its meshes drew the uuids); the new meshes (gorgelog.js) are built under withLocalUuids and draw none.
const BUILD_DRAWS = { neighborhood: 4496, park: 2360, seaside: 948, docks: 6916, woods: 12236, river: 15504, moor: 7944, pines: 11580, gorge: 1804, farm: 3284, fair: 1256, roofs: 0 }; // woods 11344 -> 12236: the Woods big-plants pass (kit crowns, hidden proxies: three makes a uuid per new geometry, material and mesh; the kit itself draws none); fair 1752 -> 1256: its four builder flower patches became fair-made tubs (polish); neighborhood 4408 -> 4496 and park 2252 -> 2300: the trial steps (src/world/trialsteps.js); slice 2: park 2300 -> 2328 (the squirrels' drey) -> 2360 (the Sure Claws drey, trials-rewards), farm 3164 -> 3236 (the paddock fence run), seaside 860 -> 948 (the seal's rock and stepping stones, src/world/trialdress.js); river 15484 -> 15504: the thicker west reedbed (more reed candidates)

function drawsOf(world) {
  // The flat trace builds a cat and the contact shadows around every area, and
  // both fill caches the area builds then reuse; do the same, uncounted.
  const scene = new THREE.Scene();
  createContactShadows(scene);
  buildCat('tabby');
  const real = Math.random;
  const seeded = mulberry32(12345);
  let draws = 0;
  Math.random = () => { draws++; return seeded(); };
  try {
    world.build(scene);
  } finally {
    Math.random = real;
  }
  return draws;
}

const hsl = (c) => new THREE.Color(c).getHSL({}, THREE.SRGBColorSpace);
const lightOf = (rgb) => new THREE.Color().setRGB(rgb[0] / 255, rgb[1] / 255, rgb[2] / 255, THREE.SRGBColorSpace).getHSL({}, THREE.SRGBColorSpace);

describe('water looks', () => {
  // ONE case, not one per area: the counts depend on which shared geometries
  // and materials earlier builds already cached, so they are only stable when
  // every world is built in the flat trace's order (BUILD_DRAWS's key order).
  // A case run alone would see cold caches and read a few draws high.
  it('every area build draws the same Math.random count as before', () => {
    const got = {};
    for (const id of Object.keys(BUILD_DRAWS)) got[id] = drawsOf(WORLDS[id]);
    expect(got).toEqual(BUILD_DRAWS);
  }, 240_000);

  it('the handle describes its water', () => {
    const fp = { id: 't', kind: 'rect', minX: 0, maxX: 10, minZ: 0, maxZ: 10 };
    const list = [fp];
    const fx = createWater(fp, { y: 0.04, color: 0x5f98a8, shores: ['maxX'], waters: list, quality: 'low' });
    expect(fx.footprint.id).toBe('t');
    expect(fx.footprint.shores).toEqual(['maxX']);
    expect(fx.y).toBe(0.04);
    expect(fx.color).toBe(0x5f98a8);
    expect(fx.style).toBe('clear');
    expect(fx.waters).toBe(list);
    expect(createWater(fp, { style: 'bog', quality: 'low' }).style).toBe('bog');
  });

  it('real areas hand their dressing the right records', () => {
    const woods = WORLDS.woods.build(new THREE.Scene()).waterFx;
    expect(woods.find((f) => f.footprint.id === 'lake').footprint.shores).toEqual(['maxX', 'maxZ']);
    const pines = WORLDS.pines.build(new THREE.Scene()).waterFx;
    expect(pines.find((f) => f.footprint.id === 'moor-river').footprint.shores).toEqual([]);
    expect(pines.find((f) => f.footprint.id === 'bog-1').style).toBe('bog');
  }, 120_000);

  it('the bog ramp stays deep and its foam stays dull', () => {
    const base = 0x4f5a33;
    const authored = hsl(base).l;
    const ramp = waterRamp(base, 'bog');
    expect(lightOf(ramp.deep).l).toBeGreaterThanOrEqual(0.8 * authored - 1e-6);
    expect(lightOf(ramp.foam).l).toBeLessThanOrEqual(0.45);
    // the clear ramp is unchanged
    expect(lightOf(waterRamp(base).foam).l).toBeCloseTo(0.93, 1);
  });

  it('the four Pines bogs are a murky green-brown', () => {
    const fx = WORLDS.pines.build(new THREE.Scene()).waterFx;
    const bogs = fx.filter((f) => /^bog-/.test(f.footprint.id));
    expect(bogs).toHaveLength(4);
    for (const b of bogs) {
      const c = hsl(b.color);
      expect(b.style).toBe('bog');
      expect(c.h).toBeGreaterThanOrEqual(0.12);
      expect(c.h).toBeLessThanOrEqual(0.25);
      expect(c.l).toBeGreaterThanOrEqual(0.2);
      expect(c.l).toBeLessThanOrEqual(0.35);
    }
  }, 120_000);
});
