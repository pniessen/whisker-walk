// The living map's movements (wave 2, slice S1: src/worldwalk/life/motion.js, parts.js, sky.js, waves.js): every moving part is
// accounted for; nothing rebuilds a shape to move; the pace (30 or 15 pictures a second, slower on a slow device, at rest after
// a quiet minute); reduced motion and the board style stand still; the clouds, gulls and foam keep to the slice's triangles.
import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import { readdirSync } from 'node:fs';
import { CATALOG } from '../src/progression.js';
import { walkMapModel } from '../src/worldwalk/model.js';
import { createWorldScene, buildTerrain } from '../src/worldwalk/scene.js';
import { drawLandmark } from '../src/worldwalk/places.js'; // (the miniatures: handed in, as index.js does once their chunk loads)
import { boardScene } from '../src/worldwalk/boardstyle.js';
import { createSway } from '../src/worldwalk/sway.js';
import { createLife } from '../src/worldwalk/life/index.js';
import { createMotion, createPace, CALM_AFTER_S } from '../src/worldwalk/life/motion.js';
import { PART_MOTION, PART_STILL, motionFor, isStill, phaseOf } from '../src/worldwalk/life/parts.js';
import { createSky, CLOUDS, BIRDS, CLOUD_FROM } from '../src/worldwalk/life/sky.js';
import { createWaves, waterline } from '../src/worldwalk/life/waves.js';
import { COAST, groundH, SEA_Y } from '../src/worldwalk/terrain.js';
import { setTele } from '../src/teleflag.js';
import { setTreehouse } from '../src/treehouseflag.js';
import { setJungle } from '../src/jungleflag.js';
import { MAP_TRI_ALLOWANCE } from './helpers/mapallowance.js';
import { readSource } from './helpers/readsrc.js';

const ids = Object.keys(CATALOG.areas);
const full = () => ({
  edition: 'canon', points: 5000, walks: Object.fromEntries([...ids, 'den'].map((id) => [id, 9])), area: 'neighborhood',
  unlocked: { cats: ['tabby'], accessories: [], areas: ids }, equipped: { cat: 'tabby' }, journal: { tngorgepark: 1 },
});
beforeAll(() => { setTele(true); setTreehouse(true); setJungle(true); });
afterAll(() => { setTele(null); setTreehouse(null); setJungle(null); });

const fake = () => ({ domElement: {}, setPixelRatio() {}, setSize() {}, render() {}, dispose() {} });
/** A stand-in element for the parts of the living map that make page boxes (regions.js): enough DOM for a build, no more. */
function stubEl() {
  const kids = [];
  return {
    className: '', style: {}, dataset: {}, textContent: '', hidden: false, type: '',
    classList: { add() {}, remove() {}, contains: () => false },
    setAttribute() {}, getAttribute: () => null, addEventListener() {}, removeEventListener() {}, remove() {},
    appendChild: (c) => { kids.push(c); return c; },
    get lastChild() { return kids[kids.length - 1]; },
  };
}
function makeRoot() {
  const attrs = new Set(), heard = new Map(), docHeard = new Map();
  const on = (map) => (type, fn) => map.set(type, fn);
  const off = (map) => (type) => map.delete(type);
  return {
    attrs, heard, docHeard, dataset: {},
    setAttribute: (k) => attrs.add(k), removeAttribute: (k) => attrs.delete(k), hasAttribute: (k) => attrs.has(k),
    addEventListener: on(heard), removeEventListener: off(heard),
    ownerDocument: { addEventListener: on(docHeard), removeEventListener: off(docHeard), createElement: () => stubEl() },
  };
}
/** The real scene with the motion on it, stepped by hand at `hz` frames a second. */
function rig({ reduced = false, lite = false, make = createWorldScene } = {}) {
  const scene = make({ reduced, landmarks: drawLandmark, createRenderer: () => /** @type {any} */ (fake()) });
  scene.resize(800, 450);
  const model = walkMapModel(full(), CATALOG);
  scene.setModel(model);
  const api = scene.api;
  const added = [];
  const root = makeRoot();
  const state = { reduced };
  const ctx = /** @type {any} */ ({
    scene: { ...api, style: api.style, parts: api.parts, coast: api.coast, cam: api.cam, add: (o) => { added.push(o); api.add(o); }, remove: (o) => { added.splice(added.indexOf(o), 1); api.remove(o); } },
    root, lite, reduced: () => state.reduced,
  });
  const f = createMotion(ctx);
  f.update?.(model, /** @type {any} */ (full()));
  f.attach?.();
  let t = 0;
  /** @returns {number} how many frames asked for a picture */
  const run = (seconds, hz = 60) => {
    let drawn = 0;
    for (let i = 0; i < Math.round(seconds * hz); i++) { t += 1 / hz; if (f.tick?.(1 / hz, t)) drawn++; }
    return drawn;
  };
  return { scene, api, model, f, run, added, root, state };
}
const meshesOf = (objects) => { const out = []; for (const o of objects) o.traverse((m) => { if (m.isMesh) out.push(m); }); return out; };
const trisOf = (m) => m.geometry.getAttribute('position').count / 3;
const poses = (parts) => JSON.stringify([...parts.values()].map((m) => [m.position.toArray(), m.quaternion.toArray(), m.scale.toArray()]));

describe('every moving part is accounted for', () => {
  it('has a motion or is on the still list, never both, and neither list names a part that is not there', () => {
    const parts = [];
    buildTerrain(walkMapModel(full(), CATALOG), parts, null, drawLandmark);
    expect(parts.length).toBeGreaterThanOrEqual(22);
    for (const { id } of parts) expect([!!motionFor(id), isStill(id)].filter(Boolean), id).toHaveLength(1);
    const names = parts.map((p) => p.id.split(':')[1]);
    for (const key of Object.keys(PART_MOTION)) expect(key.includes(':') ? parts.map((p) => p.id) : names, key).toContain(key);
    for (const key of PART_STILL) expect(names, key).toContain(key);
    expect([...PART_STILL].sort()).toEqual(['bridge', 'car', 'umbrella1', 'umbrella2']);
    expect(motionFor('atlantis:constructor')).toBeNull();
  });
  it('its phase is seeded by its name: the same every time, different from part to part', () => {
    const parts = [];
    buildTerrain(walkMapModel(full(), CATALOG), parts, null, drawLandmark);
    const ph = parts.map((p) => phaseOf(p.id));
    expect(ph).toEqual(parts.map((p) => phaseOf(p.id)));
    expect(new Set(ph).size).toBe(parts.length);
    for (const v of ph) { expect(v).toBeGreaterThanOrEqual(0); expect(v).toBeLessThan(1); }
  });
});

describe('what moves', () => {
  it('turns the parts and leaves every shape as it was built', () => {
    const r = rig();
    const meshes = [...r.api.parts.values(), ...meshesOf(r.added)];
    const shapes = () => meshes.map((m) => [m.geometry, ...['position', 'color', 'normal'].map((k) => `${m.geometry.getAttribute(k).version}`)]);
    const before = shapes(), was = poses(r.api.parts);
    r.run(8);
    expect(poses(r.api.parts)).not.toBe(was);
    expect(shapes()).toEqual(before);
    for (const id of ['neighborhood:car', 'gorge:bridge', 'seaside:umbrella1']) {
      const m = r.api.parts.get(id), at = r.api.partRest(id);
      expect(m.position.toArray(), id).toEqual([at.x, at.y, at.z]);
      expect(m.rotation.y, id).toBe(0);
    }
    expect(r.api.parts.get('fair:wheel').rotation.z).not.toBe(0);
  });
  it('takes up the new meshes when the picture is built again, where they had got to', () => {
    const r = rig();
    r.run(3);
    const old = r.api.parts.get('fair:wheel');
    r.scene.setModel(r.model);
    r.f.update(r.model, /** @type {any} */ (full()));
    const wheel = r.api.parts.get('fair:wheel');
    expect(wheel).not.toBe(old);
    expect(wheel.rotation.z).toBeCloseTo(old.rotation.z, 6);
  });
  it('is taken away whole', () => {
    const r = rig();
    r.run(1);
    expect(r.root.attrs.has('data-wwm-paced')).toBe(true);
    r.f.dispose();
    expect(r.added).toHaveLength(0);
    expect(r.root.attrs.size).toBe(0);
    expect(r.root.heard.size + r.root.docHeard.size).toBe(0);
  });
  it('comes with the living map', () => {
    const r = rig();
    const view = { appendChild: (c) => c, clientWidth: 800, clientHeight: 450 };
    const life = createLife(/** @type {any} */ ({ scene: r.api, root: makeRoot(), view, getModel: () => r.model, redraw: () => {}, lite: false, reduced: () => false }));
    life.update(r.model, /** @type {any} */ (full()));
    expect(life.tick(1 / 60, 1)).toBe(true);
    life.dispose();
  });
});

describe('the pace', () => {
  const count = (pace, seconds, hz, from = 0) => { let n = 0; for (let i = 1; i <= seconds * hz; i++) if (pace.step(from + i / hz)) n++; return n; };
  it('asks for 30 pictures a second, 15 on a slow device, whatever the display', () => {
    for (const hz of [60, 120]) {
      expect(count(createPace(), 10, hz)).toBeGreaterThanOrEqual(295);
      expect(count(createPace(), 10, hz)).toBeLessThanOrEqual(302);
      expect(count(createPace({ lite: true }), 10, hz)).toBeGreaterThanOrEqual(148);
      expect(count(createPace({ lite: true }), 10, hz)).toBeLessThanOrEqual(152);
    }
  });
  it('goes by the time that passed', () => {
    const pace = createPace();
    let sum = 0;
    for (let i = 1; i <= 600; i++) sum += pace.step(i / 60);
    expect(sum).toBeCloseTo(10, 0);
  });
  it('drops to 15 and then to still when pictures stay slower than 45 ms for 3 seconds', () => {
    const pace = createPace();
    count(pace, 2.9, 18);
    expect(pace.fps).toBe(30);
    count(pace, 0.5, 18, 2.9);
    expect(pace.fps).toBe(15);
    count(pace, 4, 18, 3.4);
    expect(pace.fps).toBe(0);
    expect(count(pace, 5, 60, 7.4)).toBe(0);
    expect(pace.live).toBe(false);
  });
  it('is not slowed by one slow stretch broken by quick frames, or by a tab put away', () => {
    const pace = createPace();
    let t = 0;
    for (let k = 0; k < 6; k++) { count(pace, 2, 18, t); t += 2; count(pace, 0.5, 60, t); t += 0.5; }
    expect(pace.fps).toBe(30);
    for (let i = 0; i < 20; i++) { t += 5; pace.step(t); }
    expect(pace.fps).toBe(30);
  });
  it('comes to rest after a quiet minute and wakes at a touch', () => {
    const pace = createPace();
    count(pace, CALM_AFTER_S - 1, 60);
    expect(pace.live).toBe(true);
    count(pace, 2, 60, CALM_AFTER_S - 1);
    expect(pace.calm).toBe(true);
    expect(count(pace, 10, 60, CALM_AFTER_S + 1)).toBe(0);
    pace.stir();
    expect(count(pace, 1, 60, CALM_AFTER_S + 11)).toBeGreaterThan(25);
  });
  it('on the map: calm leaves everything where it is, hands the idle redraw back, and a hand or the view wakes it', () => {
    const r = rig();
    const sway = createSway({ scene: () => ({ cueShown: true }), reduced: () => false, paced: () => r.root.attrs.has('data-wwm-paced') });
    r.run(1);
    expect(sway.tick(0, 10)).toBe(false);
    r.run(CALM_AFTER_S + 1);
    const was = poses(r.api.parts);
    expect(r.run(5)).toBe(0);
    expect(poses(r.api.parts)).toBe(was);
    expect(sway.tick(0, 80)).toBe(true); // the cat and the gem go on as they did before
    r.root.heard.get('pointerdown')();
    expect(r.run(1)).toBeGreaterThan(25);
    r.f.placed(() => ({ x: -50, y: -50 })); // the view as it first was
    for (const wake of [() => r.root.docHeard.get('keydown')(), () => r.f.intents([{ zoom: 1.1 }]), () => r.f.placed(() => ({ x: 300, y: 5 }))]) {
      r.run(CALM_AFTER_S + 1);
      expect(r.run(1)).toBe(0);
      wake();
      expect(r.run(1)).toBeGreaterThan(25);
    }
    r.f.placed(() => ({ x: 10, y: 10 }));
    r.run(CALM_AFTER_S + 1);
    r.f.placed(() => ({ x: 10, y: 10 })); // the same view again (something else asked for a picture) is no hand
    expect(r.run(1)).toBe(0);
  });
});

describe('reduced motion', () => {
  it('holds every part at rest, has no gulls and asks for no picture', () => {
    const r = rig({ reduced: true });
    r.run(1);
    const was = poses(r.api.parts);
    expect(r.run(10)).toBe(0);
    expect(poses(r.api.parts)).toBe(was);
    for (const [id, m] of r.api.parts) { const at = r.api.partRest(id); expect(m.position.toArray(), id).toEqual([at.x, at.y, at.z]); }
    expect(r.root.attrs.size).toBe(0);
    const flock = r.added[0].children.find((o) => !o.isMesh);
    expect(flock.visible).toBe(false);
  });
  it('switched on mid-way it puts things back, with one picture; switched off they go again', () => {
    const r = rig();
    r.run(3);
    r.state.reduced = true;
    expect(r.run(2)).toBe(1);
    expect(r.api.parts.get('fair:wheel').rotation.z).toBe(0);
    r.state.reduced = false;
    expect(r.run(1)).toBeGreaterThan(25);
  });
  it('still shows the clouds when pulled far back', () => {
    const r = rig({ reduced: true });
    r.run(1);
    r.api.cam.setWhole(true); r.api.cam.step(1);
    expect(r.run(1)).toBe(1);
    expect(meshesOf(r.added).filter((m) => m.material.transparent && m.visible).length).toBeGreaterThanOrEqual(CLOUDS);
  });
});

describe('the board style', () => {
  it('gets nothing: no parts, no coast, nothing added, nothing asked', () => {
    const r = rig({ make: boardScene(null) });
    expect(r.f).toEqual({});
    expect(r.added).toHaveLength(0);
    expect(r.run(1)).toBe(0);
  });
});

describe('the sky and the foam', () => {
  it('hides the clouds close up and fades them in from far off', () => {
    const sky = createSky();
    const clouds = sky.group.children.filter((o) => /** @type {any} */ (o).isMesh);
    expect(clouds).toHaveLength(CLOUDS);
    expect(sky.fade(0)).toBe(false);
    expect(sky.fade(CLOUD_FROM)).toBe(false);
    expect(clouds.every((c) => !c.visible)).toBe(true);
    expect(sky.fade(1)).toBe(true);
    expect(clouds.every((c) => c.visible)).toBe(true);
    expect(sky.fade(1)).toBe(false);
    expect(sky.fade(0)).toBe(true);
    expect(clouds.every((c) => !c.visible)).toBe(true);
  });
  it('has a flock of four, and none on a slow device', () => {
    expect(meshesOf([createSky().group])).toHaveLength(CLOUDS + BIRDS);
    expect(meshesOf([createSky({ lite: true }).group])).toHaveLength(CLOUDS);
  });
  it('lays the foam at the water\'s edge as drawn, facing up, in two bands under 600 triangles', () => {
    const line = waterline(COAST);
    const off = line.filter((p) => groundH(p.x + p.nx * 2.5, p.z + p.nz * 2.5) > SEA_Y + 0.1);
    expect(off.length / line.length).toBeLessThan(0.08); // (a headland here and there)
    const bands = meshesOf([createWaves(COAST).group]);
    expect(bands).toHaveLength(2);
    expect(bands.reduce((n, m) => n + trisOf(m), 0)).toBeLessThan(600);
    for (const m of bands) { const n = m.geometry.getAttribute('normal').array; for (let i = 1; i < n.length; i += 3) expect(n[i]).toBe(1); }
  });
  it('keeps the whole slice within its triangle allowance', () => {
    const r = rig();
    const tris = meshesOf(r.added).reduce((n, m) => n + trisOf(m), 0);
    expect(tris).toBeGreaterThan(300);
    expect(tris).toBeLessThanOrEqual(MAP_TRI_ALLOWANCE.MOTION);
    console.log(`map motion: ${tris} triangles of ${MAP_TRI_ALLOWANCE.MOTION}, ${meshesOf(r.added).length} extra meshes`);
  });
  it('uses only three.js classes start-up already carries', () => {
    const allowed = new Set(['Mesh', 'Group', 'MeshLambertMaterial', 'MeshBasicMaterial', 'BufferGeometry', 'Color', 'Vector3']);
    const files = readdirSync(new URL('../src/worldwalk/life/', import.meta.url)).filter((f) => f.endsWith('.js'));
    expect(files).toEqual(expect.arrayContaining(['motion.js', 'parts.js', 'sky.js', 'waves.js']));
    for (const f of ['motion.js', 'parts.js', 'sky.js', 'waves.js']) {
      const src = readSource(`src/worldwalk/life/${f}`);
      expect(src, f).not.toMatch(/import\s*\*\s*as\s+\w+\s+from\s*'three'|(await|=>)\s*import\(\s*'three/);
      for (const [, names] of src.matchAll(/import\s*\{([^}]*)\}\s*from\s*'three[^']*'/g)) {
        for (const name of names.split(',').map((s) => s.trim()).filter(Boolean)) expect(allowed.has(name), `${f}: ${name}`).toBe(true);
      }
    }
  });
});
