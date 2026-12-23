// A WAITING START IS THERE TO SEE (play-test 2026-12-22: "the chalk marks, right here" and nothing on the ground). Over every place and errand: what the words
// name (errands/startline.js) is in the scene, visible, on top of the built world (not under water, a path, a rug, a deck or a rock) and can be walked onto.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { describeRows } from './helpers/table.js';

stubCanvasDocument({ measureText: 10 });

const { ERRAND_SPOTS, errandsFor } = await import('../src/errands/spots.js');
const { startLine, startRow, HERE_R } = await import('../src/errands/startline.js');
const { createErrand } = await import('../src/errands/index.js');
const { TOUCH_R } = await import('../src/errands/markerrand.js');
const { chalkMark, pawMark, scentMark } = await import('../src/errands/startmarks.js');
const { JOB_PLACES } = await import('../src/jobs/jobflag.js');
const { AREA_LOADERS } = await import('../src/world/areas.js');
const { isWadeableAt } = await import('../src/player.js');
const { groundOf } = await import('../src/ground.js');

// what stands for each kind's start
const THING = { race: 'racePennant', hop: 'errand:mark:hop', brave: 'errand:mark:brave', sniff: 'errand:mark:sniff', stalk: 'errand:mark:stalk' };
const LEND = { parcel: 'errand:item:parcel', stray: 'errand:cat' };
const COVER = 0.02; // metres: this much over a mark's face hides it

const solid = (/** @type {any} */ o) => o.isMesh && !o.userData.noCast && o.material && !Array.isArray(o.material) && o.material.visible !== false && (!o.material.transparent || o.material.opacity > 0.5);
/** The highest built surface over (x, z) below `top`, or -Infinity. */
function surface(meshes, ray, x, z, top) {
  ray.set(new THREE.Vector3(x, top, z), new THREE.Vector3(0, -1, 0));
  return ray.intersectObjects(meshes, false)[0]?.point.y ?? -Infinity;
}
/** Sample points of a flat mark: every few vertices of its ground layers, in the world. */
function facePoints(mark) {
  mark.updateMatrixWorld(true);
  const out = [];
  for (const m of mark.children.filter((c) => c.userData.flatY !== undefined)) {
    const pos = m.geometry.getAttribute('position');
    for (let i = 0; i < pos.count; i += 7) out.push(new THREE.Vector3().fromBufferAttribute(pos, i).applyMatrix4(m.matrixWorld));
  }
  return out;
}

describe('the marks', () => {
  it('each lies within the touch reach: running onto any part starts it', () => {
    for (const make of [chalkMark, pawMark, scentMark]) {
      const far = Math.max(...facePoints(make()).map((p) => Math.hypot(p.x, p.z)));
      expect(far, make.name).toBeLessThanOrEqual(TOUCH_R);
      expect(far, `${make.name}: big enough to see`).toBeGreaterThan(0.9);
    }
  });
  it('each stands up over grass', () => {
    for (const make of [chalkMark, pawMark, scentMark]) expect(new THREE.Box3().setFromObject(make()).max.y, make.name).toBeGreaterThan(0.9);
  });
  it('turns its upright thing to the cat, so it is never seen edge-on', () => {
    const mark = chalkMark();
    mark.rotation.y = 0.4;
    mark.userData.face({ x: 9, z: 0 });
    expect(mark.getObjectByName('errand:mark:hoop').rotation.y).toBeCloseTo(Math.PI / 2 - 0.4);
  });
  it('breathes, and is held still with reduced motion', () => {
    const mark = chalkMark();
    const glow = () => mark.children.filter((c) => c.userData.glow).map((c) => c.material.opacity);
    mark.userData.pulse(1.95);
    const dim = glow();
    mark.userData.pulse(0);
    expect(glow()).toEqual(dim.map(() => 1));
    expect(Math.max(...dim)).toBeLessThan(0.8);
  });
});

describe('the way to a start', () => {
  const spot = ERRAND_SPOTS.pines.hop;
  const only = (k) => k === 'hop';
  const row = (dx) => startRow('pines', { x: spot.x + dx, z: spot.z }, only);
  it('"right here" only within HERE_R; else a way and a distance word', () => {
    expect(row(HERE_R - 0.5).text).toBe('Hop course: the chalk marks, right here');
    expect(row(5).text).toBe('Hop course: the chalk marks, to the west, very near');
    expect(row(15).text).toBe('Hop course: the chalk marks, to the west, near');
    expect(row(30).text).toBe('Hop course: the chalk marks, to the west, a little way');
    expect(row(5)).toMatchObject({ x: spot.x, z: spot.z });
  });
});

describeRows('every start the words name is there', JOB_PLACES, ({ it, beforeAll }, place) => {
  /** @type {any} */ let scene;
  /** @type {any} */ let area;
  /** @type {any[]} */ let made;
  /** @type {any[]} */ let meshes;
  beforeAll(async () => {
    const pack = await AREA_LOADERS[place]();
    scene = new THREE.Scene();
    area = pack.world.build(scene, { wind: null, gateEnds: [] });
    scene.updateMatrixWorld(true);
    meshes = [];
    scene.traverseVisible((o) => { if (solid(o)) meshes.push(o); });
    const cat = new THREE.Object3D();
    cat.position.set(area.spawn.x, 0, area.spawn.z);
    made = errandsFor(place).map((kind) => [kind, createErrand(kind, { place, scene, ground: groundOf(area), area, cat, seed: 7, log: { count: () => 0, award: () => 0 }, critters: null, course: area.raceCourse ?? area.pois })]);
  }, 120_000);

  it('named, listed, visible and free to walk onto', () => {
    for (const [kind, errand] of made) {
      const spot = kind === 'lend' ? errand.startSpot() : ERRAND_SPOTS[place][kind];
      const at = { x: spot.x, z: spot.z };
      expect(startLine(place, at, (k) => k === kind, () => spot), `${kind}: named`).toBeTruthy();
      expect(startRow(place, at, (k) => k === kind, () => spot)?.text, `${kind}: listed`).toContain('right here');
      expect(isWadeableAt(area, spot.x, spot.z), `${kind}: walkable`).toBe(true);
      const thing = scene.getObjectByName(THING[kind] ?? LEND[spot.look]);
      expect(thing, `${kind}: in the scene`).toBeTruthy();
      for (let o = thing; o; o = o.parent) expect(o.visible, `${kind}: visible`).toBe(true);
    }
  });
  it('nothing built lies over it', () => {
    const ray = new THREE.Raycaster();
    const ground = groundOf(area);
    const bad = [];
    for (const [kind] of made) {
      const mark = scene.getObjectByName(THING[kind]);
      if (!mark) continue;
      const at = ERRAND_SPOTS[place][kind];
      const foot = ground.y(at.x, at.z);
      const points = facePoints(mark);
      if (!points.length) { // (a standing thing: its top shows)
        if (new THREE.Box3().setFromObject(mark).max.y < surface(meshes, ray, at.x, at.z, foot + 0.6) + 0.2) bad.push(`${kind} buried`);
        continue;
      }
      const under = points.filter((p) => surface(meshes, ray, p.x, p.z, p.y + 0.6) > p.y + COVER);
      if (under.length > points.length * 0.1) bad.push(`${kind} (${at.x}, ${at.z}): ${under.length} of ${points.length} points covered, by up to ${Math.max(...under.map((p) => surface(meshes, ray, p.x, p.z, p.y + 0.6) - p.y)).toFixed(2)} m`);
    }
    expect(bad.join("; ")).toBe("");
  });
});
