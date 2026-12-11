// The whole cat stays out of what is drawn (owner, 2026-12-10): her nose went into the Rooftops' brick walls, she walked into
// the Docks' fish shed until it swallowed her, and the Lighthouse's lamp room was filled by a drawn floor 0.45 m over the one
// she stands on. Real builds, the real mover, the real cat's vertices.
import { describe, it, expect, beforeAll, vi } from 'vitest';
import * as THREE from 'three';
import { canvasStub } from './helpers/growriver.js';

vi.stubGlobal('document', canvasStub);

const { createPlayer } = await import('../src/player.js');
const { buildCat } = await import('../src/cat/model.js');
const { animateCat } = await import('../src/cat/animator.js');
const lighthouse = await import('../src/world/lighthouse.js');
const docks = await import('../src/world/docks.js');
const roofs = await import('../src/world/roofs.js');
const P = await import('../src/world/lighthouseplan.js');

const SKIN = 0.04; // m of fur a wall may be brushed by
const worlds = {};
beforeAll(() => {
  for (const [id, w] of Object.entries({ lighthouse, docks, roofs })) {
    const scene = new THREE.Scene();
    worlds[id] = { scene, area: w.build(scene, {}) };
  }
}, 60_000);

// Put her down at `at`, walk her the way `dir` for `frames`, and hand back every vertex of the cat as she then stands.
function walk(id, at, dir, frames = 90, breed = 'tabby') {
  const { area } = worlds[id];
  const cat = buildCat(breed);
  const g = area.ground;
  cat.position.set(at[0], at[2] ?? (g ? g.y(at[0], at[1]) : 0), at[1]);
  const player = createPlayer(new THREE.PerspectiveCamera(), null, { headless: true });
  player.setAvatar(cat, 2);
  if (g) player.setGround(g);
  player.enable();
  player.setViewYaw(Math.atan2(-dir[0], -dir[1]));
  player.setTouchMove({ x: 0, z: -1, mag: 1 });
  for (let i = 0; i < frames; i++) {
    player.update(1 / 60, area.colliders, area.bounds, area.waters);
    animateCat(cat, 'follow', i / 60, player.speed, false);
  }
  cat.updateMatrixWorld(true);
  const points = [];
  cat.traverseVisible((o) => {
    if (!o.isMesh) return;
    const pos = o.geometry.attributes.position;
    for (let k = 0; k < pos.count; k++) points.push(new THREE.Vector3().fromBufferAttribute(pos, k).applyMatrix4(o.matrixWorld));
  });
  return { cat, points };
}
const deepest = (points, depth) => Math.max(...points.map(depth));
const inBox = (x0, x1, z0, z1) => (p) => Math.min(p.x - x0, x1 - p.x, p.z - z0, z1 - p.z);

describe('the whole cat stays out of walls', () => {
  // [place, what, start, way, how far a point is into the wall]
  const CASES = [
    ['roofs', 'the alley wall, head on', [-2, 43], [0, 1], (p) => p.z - 46],
    ['roofs', 'the alley wall, walking along into it', [-8, 44.6], [0.7, 0.72], (p) => p.z - 46],
    ['roofs', 'the garden side wall', [-43.5, 40], [-1, 0], (p) => -46 - p.x],
    ['roofs', 'a garage door at a slant', [-12, 37], [0.5, -0.86], (p) => 34 - p.z],
    ['docks', 'the fish shed, corner on', [11.1, -19.66], [-0.768, -0.64], inBox(3.5, 9.5, -26, -21)],
    ['docks', 'a warehouse by its corner', [-11.6, 12.5], [0, 1], inBox(-12, 0, 15.5, 24.5)],
    ['lighthouse', 'the cottage, corner on', [-28, -3], [-1, -0.75], inBox(-36.5, -29.5, -9.5, -4.5)],
    ['lighthouse', 'the lens on its pedestal', [-20.7, -19.5, P.GALLERY_Y], [-1, -0.4], (p) => (p.y < P.GALLERY_Y + 0.9 ? 0.58 - Math.hypot(p.x - P.TOWER.x, p.z - P.TOWER.z) : -1)],
    ['lighthouse', 'the balcony rail', [-22, -16.4, P.GALLERY_Y], [-0.2, 1], (p) => Math.hypot(p.x - P.TOWER.x, p.z - P.TOWER.z) - 4.43],
  ];
  it.each(CASES)('%s: %s', (id, _what, at, dir, depth) => {
    const { points } = walk(id, at, dir);
    expect(deepest(points, depth)).toBeLessThan(SKIN);
  });

  it('the longest cat too (a Maine coon, head on at the alley wall)', () => {
    expect(deepest(walk('roofs', [-2, 43], [0, 1], 90, 'mainecoon').points, (p) => p.z - 46)).toBeLessThan(SKIN);
  });
});

describe('the lamp room', () => {
  it('has no drawn floor over the one she stands on', () => {
    const { scene } = worlds.lighthouse;
    scene.updateMatrixWorld(true);
    const stone = scene.getObjectByName('lighthousePlace').children.filter((m) => m.name.startsWith('lighthouse:stone'));
    const ray = new THREE.Raycaster();
    for (let deg = 0; deg < 360; deg += 30) {
      const a = (deg * Math.PI) / 180;
      ray.set(new THREE.Vector3(P.TOWER.x + 1.7 * Math.cos(a), P.GALLERY_Y + 2, P.TOWER.z + 1.7 * Math.sin(a)), new THREE.Vector3(0, -1, 0));
      const hit = ray.intersectObjects(stone, false)[0];
      expect(hit.point.y, `${deg} degrees`).toBeLessThan(P.GALLERY_Y + 0.05);
    }
  });

  it('she still walks in by its door and up to the lamp lever', () => {
    const a = (P.LAMP_ROOM.door * Math.PI) / 180;
    const from = [P.TOWER.x + 3.4 * Math.cos(a), P.TOWER.z + 3.4 * Math.sin(a), P.GALLERY_Y];
    const { cat } = walk('lighthouse', from, [-Math.cos(a), -Math.sin(a)], 120);
    expect(Math.hypot(cat.position.x - P.TOWER.x, cat.position.z - P.TOWER.z), 'inside the room').toBeLessThan(P.LAMP_ROOM.r);
    // round the lens (either side) to the lever opposite: the ring floor is open all the way
    const reach = [-1, 1].map((side) => {
      let at = [cat.position.x, cat.position.z, P.GALLERY_Y];
      for (let k = 1; k <= 6; k++) {
        const b = a + side * (k * Math.PI) / 6;
        const to = [P.TOWER.x + 1.35 * Math.cos(b), P.TOWER.z + 1.35 * Math.sin(b)];
        const step = walk('lighthouse', at, [to[0] - at[0], to[1] - at[1]], Math.ceil(Math.hypot(to[0] - at[0], to[1] - at[1]) * 30));
        at = [step.cat.position.x, step.cat.position.z, P.GALLERY_Y];
      }
      return Math.hypot(at[0] - P.LEVER.x, at[1] - P.LEVER.z);
    });
    expect(Math.min(...reach)).toBeLessThan(0.9);
  });
});
