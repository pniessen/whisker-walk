import './helpers/jobtools.js';
// Place jobs, seams S1: the defects that only showed when the pieces ran together in the real game.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { setCuesForced } from '../src/cues.js';
beforeEach(() => setCuesForced(false)); // the off path: these tests are about ?cues=0
import * as THREE from 'three';
import { makeDom, makeRig } from './helpers/joblive.js';

const rec = { moverCats: [], crowds: 0, crowdDisposed: 0, crowdUpdates: 0, crowdArgs: [], personCalls: 0, trails: [] };
vi.mock('../src/jobs/cuesound.js', () => ({
  createCueSounds: () => ({ play() { return { stop() {}, setLoud() {} }; }, update() {}, dispose() {} }),
}));
vi.mock('../src/jobs/sparkle.js', () => ({
  JOB_SPARKLE_COLOR: 0xffd166,
  createSparkle: () => ({ show() {}, hide() {}, pulse() {}, update() {}, dispose() {} }),
}));
vi.mock('../src/jobs/movers.js', async (orig) => {
  const real = await orig();
  return { ...real, followMover: (spec) => { const m = real.followMover(spec); return { ...m, step: (st, cat, dt) => { rec.moverCats.push({ running: cat.running }); return m.step(st, cat, dt); } }; } };
});
const fakeActor = () => ({ group: new THREE.Group(), voice: 'call', lookAt() {}, faceTo() {}, walkTo() {}, sit() {}, call() {}, act() {}, update() {}, dispose() {} });
vi.mock('../src/jobs/actors.js', () => ({
  createCatActor: () => fakeActor(),
  createCritterActor: () => fakeActor(),
  // like the real one: resolve the people factory once, into the ctx
  createPersonActor: (ctx) => {
    rec.personCalls += 1;
    if (typeof ctx.people === 'function') ctx.people = ctx.people();
    if (!ctx.people) throw new Error('no people');
    return fakeActor();
  },
}));

const { startJob, registerEnding } = await import('../src/jobs/live.js');
const { TEST_RECIPES, TEST_RECIPE } = await import('../src/jobs/testrecipes.js');

let dom, scene;
beforeEach(() => {
  dom = makeDom(); scene = new THREE.Scene();
  Object.assign(rec, { moverCats: [], crowds: 0, crowdDisposed: 0, crowdUpdates: 0, crowdArgs: [], personCalls: 0 });
  registerEnding('test-ending', () => ({ update: () => false, dispose() {} }));
});
afterEach(() => dom.restore());

const rig = (recipe, extra = {}) => makeRig(startJob, { dom, recipe, scene, ...extra });
const toMiddle = (r) => { r.frame(); r.at(6, 0, 0); r.frame(); expect(r.job.run.index).toBe(1); };

describe('item 2: running is judged against the cat\'s real pace', () => {
  const lastRunning = (r) => rec.moverCats.at(-1).running;
  it('full stick at the real pace is not running; the zoomies are; a faster pace (a quick breed) moves the line', () => {
    const r = rig(TEST_RECIPES.follow, { pace: 3.0 });
    toMiddle(r);
    r.player.inputActive = true;
    r.player.speed = 3.0; r.frame();
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 3.4; r.frame(); // 1.13 times the pace: still a walk
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 3.6; r.frame();
    expect(lastRunning(r)).toBe(true);
    r.player.speed = 3.0; r.player.zooming = true; r.frame();
    expect(lastRunning(r)).toBe(true);
    r.player.zooming = false; r.player.inputActive = false; r.player.speed = 4; r.frame(); // coasting with no input
    expect(lastRunning(r)).toBe(false);
    r.player.inputActive = true; r.player.stalking = true; r.frame(); // creeping is never running
    expect(lastRunning(r)).toBe(false);
  });
  it('a slow breed at full stick (2.4 m/s of 2.4) is not running, though a fixed 3.0 line would not have shown it either way', () => {
    const r = rig(TEST_RECIPES.follow, { pace: 2.4 });
    toMiddle(r);
    r.player.inputActive = true; r.player.speed = 2.4; r.frame();
    expect(lastRunning(r)).toBe(false);
    r.player.speed = 2.9; r.frame(); // a run for her
    expect(lastRunning(r)).toBe(true);
  });
});

describe('item 3: one crowd per job', () => {
  const fakeCrowd = () => ({ update: () => { rec.crowdUpdates += 1; }, dispose: () => { rec.crowdDisposed += 1; }, people: [] });
  const people = vi.fn((opts) => { rec.crowds += 1; rec.crowdArgs.push(opts); return fakeCrowd(); });
  const withPeople = () => {
    const r = JSON.parse(JSON.stringify(TEST_RECIPES.listen));
    r.steps[1].actors = [{ type: 'person', who: 'a', at: { x: 1, z: 1 } }, { type: 'person', who: 'b', at: { x: 2, z: 2 } }];
    r.steps[2].actors = [{ type: 'person', who: 'c', at: { x: 3, z: 3 } }];
    return r;
  };
  beforeEach(() => people.mockClear());

  it('two person actors, a later step and an ending share one crowd, built with the camera and reduced motion; dispose frees it', () => {
    const camera = new THREE.PerspectiveCamera();
    let ended = null;
    registerEnding('test-ending', (c) => { ended = c; c.actorCtx.people && (typeof c.actorCtx.people === 'function' ? (c.actorCtx.people = c.actorCtx.people()) : 0); return { update: () => false, dispose() {} }; });
    const r = rig(withPeople(), { people, camera, reducedMotion: true });
    toMiddle(r);
    expect(rec.personCalls).toBe(2);
    expect(people).toHaveBeenCalledTimes(1);
    expect(people).toHaveBeenCalledWith({ camera, reducedMotion: true });
    r.at(14, 0, 0); r.frame(); // the next step has a person too
    expect(rec.personCalls).toBe(3);
    r.at(30, 0, 0); r.frame(); // done: the ending starts
    expect(r.job.done).toBe(true);
    expect(ended.actorCtx).toBeTruthy();
    expect(people).toHaveBeenCalledTimes(1);
    expect(rec.crowds).toBe(1);
    expect(rec.crowdDisposed).toBe(0);
    r.job.dispose();
    expect(rec.crowdDisposed).toBe(1);
    r.job.dispose();
    expect(rec.crowdDisposed).toBe(1);
  });

  it('the crowd\'s LOD is updated every frame, and a job with no people never builds one', () => {
    const camera = new THREE.PerspectiveCamera();
    const r = rig(withPeople(), { people, camera });
    toMiddle(r);
    const before = rec.crowdUpdates;
    r.frames(3);
    expect(rec.crowdUpdates).toBe(before + 3);
    const q = rig(TEST_RECIPES.listen, { people, camera });
    people.mockClear(); toMiddle(q); q.job.dispose();
    expect(people).not.toHaveBeenCalled();
    r.job.dispose();
  });
});

describe('item 9: the tests draw with the same three.js members as the real walk', () => {
  it('the helper reads JOB_THREE from walk.js, and every THREE.<Member> in src/jobs/ is in it', async () => {
    const { jobThreeMembers } = await import('./helpers/jobtools.js');
    const { readdirSync, readFileSync } = await import('node:fs');
    const members = new Set(jobThreeMembers());
    expect(members.size).toBeGreaterThan(8);
    expect(members.has('Group')).toBe(true);
    const dir = new URL('../src/jobs/', import.meta.url);
    const used = new Map();
    const files = readdirSync(dir, { recursive: true }).map(String).filter((n) => n.endsWith('.js'));
    expect(files.some((n) => n.startsWith('places')), 'the places folder is scanned too').toBe(true);
    for (const f of files) {
      const src = readFileSync(new URL(f, dir), 'utf8').replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|[^:])\/\/.*$/gm, '$1');
      expect(src, `${f} must not import three itself`).not.toMatch(/from\s+['"]three['"]/);
      for (const m of src.matchAll(/\bTHREE\.(\w+)/g)) if (!members.has(m[1])) used.set(`${f}: ${m[1]}`, true);
    }
    expect([...used.keys()]).toEqual([]);
  });
});

describe('item 6: the job item\'s mesh and label', () => {
  it('every item kind builds a small mesh (300 triangles at most, the kitten exempt), with no casters, and has a label', async () => {
    const { buildItemMesh, itemLabel } = await import('../src/jobs/itemmeshes.js');
    const { ITEM_KINDS } = await import('../src/jobs/recipe.js');
    for (const kind of ITEM_KINDS) {
      const m = buildItemMesh(kind);
      expect(m?.isObject3D, kind).toBe(true);
      let tris = 0, meshes = 0;
      m.traverse((o) => {
        if (!o.isMesh) return;
        meshes += 1;
        expect(o.castShadow, `${kind} casts`).toBe(false);
        const g = o.geometry;
        tris += (g.index ? g.index.count : g.attributes.position.count) / 3;
      });
      expect(meshes, kind).toBeGreaterThan(0);
      if (kind !== 'kitten') expect(tris, kind).toBeLessThanOrEqual(300);
      const box = new THREE.Box3().setFromObject(m);
      const size = box.getSize(new THREE.Vector3());
      expect(Math.max(size.x, size.y, size.z), `${kind} size`).toBeLessThan(kind === 'kitten' ? 1.1 : kind === 'key' ? 0.6 : 0.5); // (the kitten is half a cat and the key is big: both must read from across a quay)
      expect(itemLabel(kind), kind).toMatch(/\S/);
      expect(itemLabel(kind), kind).not.toMatch(/\b(kit|clan|warrior|apprentice)\b/i); // everyday words only (no kit, no series words)
    }
    expect(buildItemMesh('ball')).toBeNull();
  });
});

describe('item 5/6 live: the item\'s own mesh and label reach the world; a grab step hands the item on in her mouth', () => {
  const grabRecipe = () => {
    const r = JSON.parse(JSON.stringify(TEST_RECIPES.carry));
    r.steps[1] = { ...r.steps[1], where: { x: 14, z: 0, r: 2 }, grab: true, itemAt: { x: 12, z: 3 }, autoDrop: undefined };
    r.steps.splice(2, 0, { ...JSON.parse(JSON.stringify(TEST_RECIPES.carry.steps[1])), where: { x: 20, z: 0, r: 2 }, handoff: { sight: 'a small light', at: { x: 20, z: 0 } }, beacon: { sight: 'a small light', at: { x: 20, z: 0 } }, notice: { x: 20, y: 0.5, z: 0 }, itemAt: { x: 12, z: 3 }, autoDrop: true });
    return r;
  };
  it('a grab step then a delivery step: the item is set down once, not put back while held, and showAt only at the delivery', () => {
    const r = rig(grabRecipe());
    toMiddle(r);
    expect(r.items.addHidden).toHaveBeenCalledTimes(1);
    const arg = r.items.addHidden.mock.calls[0][0];
    expect(arg).toMatchObject({ id: 'test-ball', kind: 'fish', x: 12, z: 3, label: 'fish' });
    expect(arg.mesh.isObject3D).toBe(true);
    expect(r.placed).toEqual([{ id: 'test-ball', x: 12, z: 3 }]);
    r.at(12, 0, 3); r.frame();
    expect(r.job.run.index).toBe(1);
    r.session.carry.mouth.held = { id: 'test-ball', job: true, label: 'fish' };
    r.frame(); // grabbed: that step is done wherever she stands
    expect(r.job.run.index).toBe(2);
    expect(r.items.showAt).not.toHaveBeenCalled();
    expect(r.items.take).not.toHaveBeenCalled();
    expect(r.placed).toHaveLength(1); // not put back on the ground under her mouth
    expect(r.session.carry.mouth.held).not.toBeNull();
    r.at(20, 0, 0); r.frame(); // delivered
    expect(r.items.showAt).toHaveBeenCalledWith('test-ball', 20, 0);
    expect(r.job.run.index).toBe(3);
  });
});

describe('ladder target: the item until it is held, then the delivery spot', () => {
  const recipe = () => { const r = JSON.parse(JSON.stringify(TEST_RECIPES.carry)); r.steps[1].itemAt = { x: 12, z: 3 }; return r; };
  const idle = (r, secs) => { for (let i = 0; i < secs; i++) r.frame(1); };

  it('rung 2 trots toward the item; rung 3 lays its trail toward the item, then toward the spot once the item is in her mouth', () => {
    const r = rig(recipe());
    toMiddle(r);
    idle(r, 95);
    expect(r.session.autoTrot.to).toEqual({ x: 12, z: 3 });
    r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenLastCalledWith({ x: 6, z: 0 }, { x: 12, z: 3 }, expect.anything());
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    r.frame(1); // she has it: that is progress, and the ladder starts again
    r.job.ask();
    expect(r.session.scent.trailTo).toHaveBeenLastCalledWith({ x: 6, z: 0 }, { x: 14, z: 0 }, expect.anything());
  });

  it('with the item held, rung 2 trots toward the delivery spot', () => {
    const r = rig(recipe());
    toMiddle(r);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    idle(r, 95);
    expect(r.session.autoTrot.to).toEqual({ x: 14, z: 0 });
  });

  it('a step with no item aims at where', () => {
    const r = rig(TEST_RECIPES.listen);
    toMiddle(r);
    idle(r, 95);
    expect(r.session.autoTrot.to).toEqual({ x: 14, z: 0 });
  });
});

describe('reach holding, live', () => {
  it('done only while the item is in her mouth; the item is set up like a carry\'s and left in her mouth when the step ends', () => {
    const r0 = JSON.parse(JSON.stringify(TEST_RECIPES.reach));
    r0.steps[1] = { ...r0.steps[1], holding: 'test-ball', itemAt: { x: 10, z: 2 }, itemKind: 'key' };
    const r = rig(r0);
    toMiddle(r);
    expect(r.items.addHidden).toHaveBeenCalledWith(expect.objectContaining({ id: 'test-ball', kind: 'key', label: 'key' }));
    r.at(14, 2, 0); r.frames(2);
    expect(r.job.run.index).toBe(1); // up there, but empty-mouthed
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    r.frame();
    expect(r.job.run.index).toBe(2);
    expect(r.session.carry.mouth.held).not.toBeNull();
    expect(r.items.take).not.toHaveBeenCalled();
  });
});

describe('item meshes are lit and have normals', () => {
  it('every part uses a lit (standard) material over a geometry with normals; a grab step\'s second step builds no second drawing', async () => {
    const { buildItemMesh } = await import('../src/jobs/itemmeshes.js');
    const { ITEM_KINDS } = await import('../src/jobs/recipe.js');
    for (const kind of ITEM_KINDS.filter((k) => k !== 'kitten')) {
      buildItemMesh(kind).traverse((o) => {
        if (!o.isMesh) return;
        expect(o.material.isMeshStandardMaterial, kind).toBe(true);
        expect(o.geometry.attributes.normal?.count, kind).toBe(o.geometry.attributes.position.count);
      });
    }
    // a second step for an item already in the world builds no drawing; one built but not taken is freed
    const r0 = JSON.parse(JSON.stringify(TEST_RECIPES.carry));
    r0.steps[1] = { ...r0.steps[1], grab: true, autoDrop: undefined };
    r0.steps.splice(2, 0, { ...JSON.parse(JSON.stringify(TEST_RECIPES.carry.steps[1])), where: { x: 20, z: 0, r: 2 }, handoff: { sight: 'a small light', at: { x: 20, z: 0 } }, beacon: { sight: 'a small light', at: { x: 20, z: 0 } }, notice: { x: 20, y: 0.5, z: 0 }, autoDrop: true });
    const r = rig(r0);
    r.items.list = [];
    r.items.addHidden.mockImplementation((c) => { r.items.added.push(c); if (!r.items.list.some((i) => i.id === c.id)) r.items.list.push({ id: c.id, mesh: c.mesh }); return r.items.list.find((i) => i.id === c.id); });
    toMiddle(r);
    r.session.carry.mouth.held = { id: 'test-ball', job: true };
    r.frame();
    expect(r.job.run.index).toBe(2);
    expect(r.items.addHidden).toHaveBeenCalledTimes(2);
    expect(r.items.addHidden.mock.calls[0][0].mesh.isObject3D).toBe(true);
    expect(r.items.addHidden.mock.calls[1][0].mesh).toBeUndefined();
  });
});
