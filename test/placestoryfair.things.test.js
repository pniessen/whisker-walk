// What the Fairground story adds to the picture (src/placestory/fair/things.js): the walking rival and the props, inside
// the spec's room under the Fair's triangle cap. (The whole Fair is counted in test/fairgames.test.js.)
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();
const { buildFairCast, RIBBONS_MAX } = await import('../src/placestory/fair/things.js');

function count(objects) {
  let triangles = 0, meshes = 0, casters = 0;
  for (const o of objects) {
    o.traverse((m) => {
      if (!m.isMesh) return;
      meshes += 1;
      triangles += (m.geometry.index ? m.geometry.index.count : m.geometry.attributes.position.count) / 3;
      if (!m.userData.noCast || m.castShadow) casters += 1;
    });
  }
  return { triangles, meshes, casters };
}

describe('the story’s cast and props', () => {
  const cast = buildFairCast();
  it('the rival is the stray’s simple cat, short-furred ginger: 5,016 triangles in 25 meshes, casting nothing', () => {
    expect(count([cast.rival])).toEqual({ triangles: 5016, meshes: 25, casters: 0 });
    expect(cast.rival.userData.breed).toBe('tabby');
  });
  it('every other story thing together is at most 700 triangles in 10 meshes, casting nothing', () => {
    const props = count(Object.values(cast.props));
    expect(props.triangles).toBeLessThanOrEqual(700);
    expect(props.meshes).toBeLessThanOrEqual(10);
    expect(props.casters).toBe(0);
  });
  it('freeing him at the walk’s end frees nothing her own cat shares', async () => {
    const { buildCat } = await import('../src/cat/model.js');
    const used = (o) => { const set = new Set(); o.traverse((m) => { if (m.geometry) set.add(m.geometry); for (const x of [].concat(m.material ?? [])) set.add(x); }); return set; };
    for (const simple of [false, true]) {
      const hers = used(buildCat('tabby', undefined, { simple }));
      expect([...used(cast.rival)].filter((x) => hers.has(x))).toEqual([]);
    }
  });
  it('all is the rival and the props, nothing else', () => {
    expect(cast.all).toHaveLength(1 + Object.keys(cast.props).length);
  });
  it('a row of ribbons shows as many as it is told', () => {
    const row = cast.props.hers;
    cast.ribbons(row, 0);
    expect(row.visible).toBe(false);
    cast.ribbons(row, 2);
    const one = row.geometry.attributes.position.count / RIBBONS_MAX;
    expect(row.visible).toBe(true);
    expect(row.geometry.drawRange.count).toBe(2 * one);
    cast.ribbons(row, 99);
    expect(row.geometry.drawRange.count).toBe(RIBBONS_MAX * one);
  });
  it('building it throws none of the walk’s dice', () => {
    const real = Math.random;
    let drawn = 0;
    Math.random = () => { drawn += 1; return real(); };
    try { buildFairCast(); } finally { Math.random = real; }
    expect(drawn).toBe(0);
  });
});
