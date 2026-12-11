// The view fade (src/world/viewfade.js): parts of a place's merged meshes get out of the camera's way, and come back.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';
import { stubCanvasDocument } from './helpers/canvas.js';
import { createViewFade } from '../src/world/viewfade.js';
import { createTreeFade, findFadeOccluders, FADE_OPACITY } from '../src/treefade.js';

stubCanvasDocument();

const box = (x, y, z, indexed = false) => {
  const g = new THREE.BoxGeometry(1, 1, 1).translate(x, y, z);
  return indexed ? g : g.toNonIndexed();
};
// a floor that never fades, a "roof" drawn in two pieces with a wall piece between them, all in one mesh
function synthetic({ indexed = false, under = false } = {}) {
  const pieces = [box(0, 0, 0, indexed), box(0, 3, 0, indexed), box(9, 0, 0, indexed), box(1, 3, 0, indexed)];
  const material = new THREE.MeshBasicMaterial();
  const mesh = new THREE.Mesh(mergeGeometries(pieces), material);
  const fade = createViewFade((bb) => (bb.min.y > 2 ? { id: 'roof', under } : null));
  fade.mark(mesh, pieces);
  fade.attach();
  const scene = new THREE.Scene();
  scene.add(mesh);
  return { scene, mesh, material, fade };
}
const view = (cam, look) => ({ cam, look });
const BLOCKED = view({ x: 0.5, y: 6, z: 0 }, { x: 0.5, y: 0.6, z: 0 }); // straight down through the roof
const CLEAR = view({ x: 0, y: 1, z: 8 }, { x: 0, y: 0.6, z: 3 });
const faded = (mesh) => Array.isArray(mesh.material);
// the world y of the first vertex of a group
const yOf = (geo, group) => geo.attributes.position.getY(geo.index ? geo.index.getX(group.start) : group.start);

describe('view fade: parts of a merged mesh', () => {
  for (const indexed of [false, true]) {
    it(`fades only the part in the way, as one group, and puts the mesh back (${indexed ? 'indexed' : 'non-indexed'})`, () => {
      const { mesh, material, fade } = synthetic({ indexed });
      const verts = mesh.geometry.attributes.position.count;
      fade.update(1, BLOCKED);
      expect(faded(mesh)).toBe(true);
      expect(mesh.material).toHaveLength(2);
      expect(mesh.material[0]).toBe(material);
      expect(mesh.material[1].transparent).toBe(true);
      expect(mesh.material[1].opacity).toBeCloseTo(FADE_OPACITY);
      expect(material.opacity).toBe(1);
      // the two roof pieces were laid side by side: one faded group, and it holds only roof vertices
      const out = mesh.geometry.groups.filter((g) => g.materialIndex === 1);
      expect(out).toHaveLength(1);
      expect(yOf(mesh.geometry, out[0])).toBeGreaterThan(2);
      expect(mesh.geometry.groups.reduce((n, g) => n + g.count, 0)).toBe(indexed ? mesh.geometry.index.count : verts);
      expect(mesh.geometry.attributes.position.count).toBe(verts);
      fade.update(1, CLEAR);
      expect(mesh.material).toBe(material);
      expect(mesh.geometry.groups).toHaveLength(0);
    });
  }

  it('eases rather than snaps, and snaps under reduced motion', () => {
    const { fade } = synthetic();
    fade.update(0.05, BLOCKED);
    const [roof] = fade.parts();
    expect(roof.op).toBeLessThan(1);
    expect(roof.op).toBeGreaterThan(FADE_OPACITY);
    fade.update(0.05, BLOCKED, null, true);
    expect(roof.op).toBe(FADE_OPACITY);
  });

  it('hides a part the camera is inside, and fades one in the way of either cat', () => {
    const { fade } = synthetic();
    fade.update(1, view({ x: 0.5, y: 3, z: 0 }, { x: 0.5, y: 0.6, z: 5 }));
    expect(fade.parts()[0].op).toBe(0);
    fade.update(1, CLEAR, BLOCKED);
    expect(fade.parts()[0].op).toBeCloseTo(FADE_OPACITY);
  });

  it('a roof marked `under` fades while the cat is beneath it, wherever the camera looks from', () => {
    const level = view({ x: 0.5, y: 0.8, z: 9 }, { x: 0.5, y: 0.6, z: 0 });
    const plain = synthetic();
    plain.fade.update(1, level);
    expect(faded(plain.mesh)).toBe(false);
    const cover = synthetic({ under: true });
    cover.fade.update(1, level);
    expect(faded(cover.mesh)).toBe(true);
  });

  it('the tree fade finds it, warms it, drives it and lets it go', () => {
    const { scene, mesh, material } = synthetic();
    const treeFade = createTreeFade(findFadeOccluders(scene));
    let warm = false;
    treeFade.prewarm(() => { warm = faded(mesh); });
    expect(warm).toBe(true);
    expect(mesh.material).toBe(material);
    treeFade.update(1, { position: BLOCKED.cam }, BLOCKED.look);
    expect(faded(mesh)).toBe(true);
    treeFade.dispose();
    expect(mesh.material).toBe(material);
    expect(mesh.geometry.groups).toHaveLength(0);
  });
});

// The marked places: from the spots the story clarity check named, what was in the way is now see-through.
describe('view fade: the places that mark their parts', () => {
  async function place(name, loader) {
    if (loader) await (await import(`../src/world/${name}stages.js`))[loader]();
    const scene = new THREE.Scene();
    (await import(`../src/world/${name}.js`)).build(scene);
    const fades = findFadeOccluders(scene).filter((o) => o.view).map((o) => o.view);
    expect(fades.length).toBeGreaterThan(0);
    return (cam, look) => {
      for (const f of fades) f.update(1, view(cam, look));
      return fades.flatMap((f) => f.parts()).filter((p) => p.op < 1).map((p) => p.id);
    };
  }

  it('Jungle: the roof and what hangs from it, on the veranda by Mossy; solid again on the far lawn', async () => {
    const look = await place('jungle', 'loadJungleStages');
    expect(look({ x: -5.8, y: 3.4, z: 21.9 }, { x: -5.8, y: 1.15, z: 17.4 })).toContain('roof');
    expect(look({ x: -5.8, y: 2.8, z: 34 }, { x: -5.8, y: 1, z: 29 })).not.toContain('roof');
  });

  it('Treehouse: the leaf clumps a high camera sits among, none of them at the walk\'s own height on the roots', async () => {
    const look = await place('treehouse', 'loadTreehouseStages');
    const { canopyLumps } = await import('../src/world/treehousenature.js');
    const lump = canopyLumps().at(-9); // one of the great oak's own clumps
    expect(look({ x: lump.x, y: lump.y, z: lump.z }, { x: 0, y: 6.2, z: -14 }).some((id) => id.startsWith('canopy:'))).toBe(true);
    expect(look({ x: 0, y: 2.8, z: 29.5 }, { x: 0, y: 0.6, z: 25 })).toEqual([]);
  });

  it('Snowville: a cottage between the camera and the cat, not the one behind her', async () => {
    const look = await place('snowville', 'loadSnowvilleStages');
    const { COTTAGES } = await import('../src/world/snowvilleplan.js');
    const k = COTTAGES[0];
    expect(look({ x: k.x - 5, y: 2.2, z: k.z }, { x: k.x + 6, y: 0.6, z: k.z })).toContain(`cottage:${k.id}`);
    expect(look({ x: k.x + 11, y: 2.2, z: k.z }, { x: k.x + 6.5, y: 0.6, z: k.z })).not.toContain(`cottage:${k.id}`);
  });

  it('Greenhouse: a monstera standing between the camera and the cat', async () => {
    const look = await place('greenhouse', null);
    const [x, z] = (await import('../src/world/greenhouseplan.js')).MONSTERA_SPOTS[0];
    expect(look({ x, y: 2.2, z: z + 2.5 }, { x, y: 0.6, z: z - 2 })).toContain('monstera:0');
  });
});
