// What the shared trees cost in each world's build (tree count, triangles, meshes), against the numbers recorded from main before the
// leafy-crowns pass (test/fixtures/trees-census.json). Triangles may rise at most 25 percent, meshes may not rise. Set TREES_PRINT=1 to print the table.
import { readFileSync } from 'node:fs';
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { treeCensus } from './helpers/treecensus.js';

stubCanvasDocument();

const WORLDS = ['park', 'woods', 'pines', 'river', 'neighborhood', 'farm', 'seaside', 'castlehill'];
/** @type {Record<string, () => Promise<{ build: Function }>>} */
const LOAD = {
  park: () => import('../src/world/park.js'), woods: () => import('../src/world/woods.js'), pines: () => import('../src/world/pines.js'),
  river: () => import('../src/world/river.js'), neighborhood: () => import('../src/world/neighborhood.js'), farm: () => import('../src/world/farm.js'),
  seaside: () => import('../src/world/seaside.js'), castlehill: () => import('./budgetworlds/castlehill.js'),
};
const fixture = () => JSON.parse(readFileSync(new URL('./fixtures/trees-census.json', import.meta.url), 'utf8'));

describe('shared trees: cost per world against main', () => {
  for (const name of WORLDS) {
    it(`${name}: same tree count and meshes, triangles within 25 percent`, async () => {
      const { build } = await LOAD[name]();
      const scene = new THREE.Scene();
      build(scene);
      const c = treeCensus(scene);
      if (process.env.TREES_PRINT) console.log(`CENSUS ${name} ${JSON.stringify(c)}`);
      const was = fixture().before[name];
      if (!was) return;
      expect(c.treeCount).toBe(was.treeCount);
      expect(c.treeMeshes).toBeLessThanOrEqual(was.treeMeshes);
      expect(c.worldMeshes).toBeLessThanOrEqual(was.worldMeshes);
      expect(c.worldTris).toBeLessThanOrEqual(was.worldTris + 0.25 * was.worldTris);
      // the trees' own triangles rise more than the world's (a leafy oak is 1.6x the old one); the world's total above is what is held to 25 percent
      expect(c.treeTris).toBeLessThanOrEqual(was.treeTris * 1.75);
    });
  }
});
