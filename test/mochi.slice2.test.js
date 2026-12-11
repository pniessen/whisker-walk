// Mochi slice 2, the parts that need no walk: her record's bits, the home line and map mark, the prey watch, the Hush try, the den shelf.
import { describe, it, expect, afterEach } from 'vitest';
import * as N from '../src/placestory/mochi/next.js';
import { nextThing } from '../src/ui/nextthing.js';
import { worldMapModel } from '../src/worldmap.js';
import { renderWorldMapHtml } from '../src/ui/territorymap.js';
import { CATALOG } from '../src/progression.js';
import { setMochiForced, quietStoryJobs } from '../src/placestory/hook.js';
import * as THREE from 'three';
import { createSight, hushAsk, createPreyWatch, hushTryPath, lessonPose } from '../src/placestory/mochi/slice2.js';
import * as P from '../src/placestory/mochi/pose.js';
import { createLesson } from '../src/placestory/mochi/lesson.js';
import { createShelf } from '../src/placestory/mochi/slice2.js';
import { cleanPlaceStories } from '../src/placestory/save.js';
import { writePlaceStory, storyRecord } from '../src/placestory/change.js';

const rec = (flags = 0, keeps = 0, slot = []) => ({ step: 0, done: 0, flags, keeps, best: [0, 0, 0, 0], time: [0, 0, 0, 0], slot: [...slot, 0, 0, 0, 0, 0, 0, 0, 0].slice(0, 8) });
const state = (flags, extra = {}) => ({ kitten: { stage: 3 }, placeStories: { mochi: rec(flags, extra.keeps ?? 0, extra.slot ?? []) }, area: 'neighborhood', walks: { neighborhood: 5 }, unlocked: { areas: ['neighborhood', 'farm'] }, ...extra.s });
afterEach(() => setMochiForced(null));
const NOCLAN = { ...CATALOG, areas: Object.fromEntries(Object.entries(CATALOG.areas).filter(([id]) => id !== 'woods')) }; // (no Woods yet: the clan pick is not due, so the home line is free for her)

describe('her record, slice 2', () => {
  it('the Hayloft waits once Up is learned and she is home, until it is done; no new save field is needed', () => {
    expect(N.mochiHayloftWaits(state(0))).toBe(false);
    expect(N.mochiHayloftWaits(state(N.FLAG_UP))).toBe(true);
    expect(N.mochiHayloftWaits(state(N.FLAG_UP | N.HAYLOFT.done))).toBe(false);
    expect(N.mochiHayloftWaits({ ...state(N.FLAG_UP), kitten: { stage: 1 } })).toBe(false);
    expect(N.mochiNext(state(N.FLAG_UP))).toEqual({ place: 'farm' });
    expect(N.mochiNext(state(N.FLAG_UP | N.HAYLOFT.done))).toBeNull(); // (the pointer goes when none waits)
  });
  it('the bits fit the existing record: flags and keeps within 30 bits, the shelf in slot[2], and they survive the sanitizer', () => {
    const all = N.FLAG_UP | N.FLAG_HUSH | N.HAYLOFT.seen | N.HAYLOFT.done | N.HAYLOFT.clean;
    expect(all).toBeLessThan(2 ** 30);
    const s = { placeStories: { mochi: rec(all, N.KEEP_MOUSE, [1, 4, 1]) } };
    expect(cleanPlaceStories(s.placeStories).mochi.flags).toBe(all);
    expect(cleanPlaceStories(s.placeStories).mochi.slot[N.SLOT_SHELF]).toBe(1);
  });
  it('a keepsake is due on the shelf until slot[2] says it stands there', () => {
    expect(N.mochiShelfDue(state(N.FLAG_UP, { keeps: N.KEEP_MOUSE }))).toBe(true);
    expect(N.mochiShelfDue(state(N.FLAG_UP, { keeps: N.KEEP_MOUSE, slot: [0, 0, 1] }))).toBe(false);
    expect(N.mochiShelfDue(state(N.FLAG_UP))).toBe(false);
  });
  it('writing the Hayloft through the host’s writer only turns bits on', () => {
    const st = { placeStories: {}, unlocked: { accessories: [] } };
    writePlaceStory(st, 'mochi', { flags: N.FLAG_UP });
    writePlaceStory(st, 'mochi', { flags: N.HAYLOFT.done | N.HAYLOFT.clean, keeps: N.KEEP_MOUSE });
    writePlaceStory(st, 'mochi', { flags: N.HAYLOFT.seen });
    const r = storyRecord(st, 'mochi');
    expect(r.flags).toBe(N.FLAG_UP | N.HAYLOFT.done | N.HAYLOFT.clean | N.HAYLOFT.seen);
    expect(r.keeps).toBe(N.KEEP_MOUSE);
  });
});

describe('the pointer', () => {
  it('the home line says where she wants to go, a tap takes her there, and it is one line', () => {
    setMochiForced(true);
    const s = state(N.FLAG_UP, { s: { tutorial: { first: 'done' } } });
    const t = nextThing(s, { catalog: NOCLAN });
    expect(t.id).toBe('mochi.next');
    expect(t.action).toBe('place');
    expect(t.place).toBe('farm');
    expect(t.text).toMatch(/^Mochi wants to go to .*[Ff]arm/);
  });
  it('off with ?mochi=0, and gone once the Hayloft is done', () => {
    setMochiForced(false);
    expect(nextThing(state(N.FLAG_UP), { catalog: NOCLAN }).id).not.toBe('mochi.next');
    setMochiForced(true);
    expect(nextThing(state(N.FLAG_UP | N.HAYLOFT.done), { catalog: NOCLAN }).id).not.toBe('mochi.next');
  });
  it('her face is on the Farm on the map while it waits, and nowhere after', () => {
    setMochiForced(true);
    const on = worldMapModel(state(N.FLAG_UP), CATALOG);
    expect(on.regions.filter((r) => r.mochi).map((r) => r.areaId)).toEqual(['farm']);
    expect(renderWorldMapHtml(on)).toContain('tm-mochi');
    const off = worldMapModel(state(N.FLAG_UP | N.HAYLOFT.done), CATALOG);
    expect(off.regions.some((r) => r.mochi)).toBe(false);
    expect(renderWorldMapHtml(off)).not.toContain('tm-mochi');
  });
  it('the Farm’s barn-kitten job is hushed while the Hayloft waits (it borrows the same cats), and only then', () => {
    setMochiForced(true);
    const pick = { id: 'farm-kitten' };
    const other = { id: 'farm-chicks' };
    expect(quietStoryJobs('farm', state(N.FLAG_UP), undefined, pick)).toBeNull();
    expect(quietStoryJobs('farm', state(N.FLAG_UP), undefined, other)).toBe(other);
    expect(quietStoryJobs('farm', state(N.FLAG_UP | N.HAYLOFT.done), undefined, pick)).toBe(pick);
    expect(quietStoryJobs('farm', state(0), undefined, pick)).toBe(pick);
  });
});

describe('Hush', () => {
  const crit = (id, x, z, fleeing = false, type = 'mouse') => ({ id, type, fleeing, group: { position: { x, z } } });
  it('the prey watch: clean until the prey bolts while the cat creeps up on it, and it forgets when the cat goes away', () => {
    const list = [crit('m1', 3, 0)];
    const w = createPreyWatch({ critters: { list } });
    expect(w.near({ x: 0, z: 0 }).c.id).toBe('m1');
    expect(w.stalk.bolted).toBe(false);
    list[0].fleeing = true; w.near({ x: 0, z: 0 });
    expect(w.stalk.bolted).toBe(true);
    list[0].fleeing = false; w.near({ x: 40, z: 0 });
    expect(w.stalk.bolted).toBe(false);
    expect(createPreyWatch({ critters: { list: [crit('c', 1, 1, false, 'cow')] } }).near({ x: 0, z: 0 })).toBeNull(); // (a cow is not prey)
  });
  it('the try path ends half a metre short of the prey', () => {
    const { base, land } = hushTryPath({ x: 0, z: 0 }, { x: 4, z: 0 });
    expect(base).toEqual({ x: 0, y: 0, z: 0 });
    expect(land.x).toBeCloseTo(3.5, 5);
  });
  it('the try path stays in the camera: out of view, her start is drawn in toward the cat', () => {
    const walk = { camera: new THREE.PerspectiveCamera(50, 16 / 9, 0.1, 100) };
    walk.camera.position.set(0, 3, 6); walk.camera.lookAt(0, 0, 0); walk.camera.updateMatrixWorld();
    const sight = createSight(walk); sight.update();
    const cat = { x: 0, z: 0 };
    const from = { x: 0, z: 30 }; const prey = { x: 1, z: 1 }; // she stands far behind the camera
    expect(sight.view(from.x, 0, from.z)).toBe(false);
    const { base, land } = hushTryPath(from, prey, { view: sight.view, cat });
    for (const u of [0, 0.5, 1]) expect(sight.view(base.x + (land.x - base.x) * u, 0, base.z + (land.z - base.z) * u)).toBe(true);
    expect(hushTryPath({ x: 0, z: 2 }, prey, { view: sight.view, cat }).base).toEqual({ x: 0, y: 0, z: 2 }); // already in view: unchanged
  });
  it('the next show is asked for once one is done, and the mark goes while a show runs, when the prey bolts, or when she has learned it', () => {
    const prey = { c: { group: { position: { x: 3, z: 4 } } } };
    expect(hushAsk({ learned: false, halves: 2, phase: 'idle' }, prey)).toEqual({ n: 2, at: { x: 3, z: 4 } });
    expect(hushAsk({ learned: false, halves: 0, phase: 'idle' }, prey)).toBeNull(); // (no show yet: the lesson is not asking)
    expect(hushAsk({ learned: false, halves: 2, phase: 'try' }, prey)).toBeNull();
    expect(hushAsk({ learned: true, halves: 0, phase: 'idle' }, prey)).toBeNull();
    expect(hushAsk({ learned: false, halves: 2, phase: 'idle' }, { c: { ...prey.c, fleeing: true } })).toBeNull();
    expect(hushAsk({ learned: false, halves: 2, phase: 'idle' }, null)).toBeNull();
  });
  it('the three tries: she rushes and stops, creeps nearly all the way with her back lashing, and creeps perfectly then pounces', () => {
    const early = P.hushTry('early', 1.5); const near = P.hushTry('near', 1.9); const win = P.hushTry('win', 2.2);
    expect(early.u).toBeCloseTo(0.5, 1);
    expect(near.u).toBeGreaterThan(0.5); expect(near.u).toBeLessThan(0.9);
    expect(Math.abs(P.hushTry('near', 1.5).roll)).toBeGreaterThan(0.01);
    expect(win.u).toBeGreaterThan(0.9);
    expect(P.hushTry('win', 2.6).y).toBeGreaterThan(0.05); // the pounce
    expect(P.creep(0).squash).toBeLessThan(0.8); // flat
  });
  it('the lesson’s pose: her try moves her between the two points, and the can’t for Hush is a rush', () => {
    const l = createLesson({});
    l.cant();
    const k = { position: { x: 0, y: 0, z: 0, set(x, y, z) { this.x = x; this.y = y; this.z = z; } } };
    const ground = { y: () => 0 };
    expect(lessonPose(l, true, { base: null, land: null }, ground, k)).toEqual(P.rush(0));
    expect(lessonPose(l, false, { base: null, land: null }, ground, k)).toEqual(P.cant(0));
    l.s.phase = 'try'; l.s.kind = 'win'; l.s.t = 3;
    lessonPose(l, true, { base: { x: 0, y: 0, z: 0 }, land: { x: 2, y: 0, z: 0 } }, ground, k);
    expect(k.position.x).toBeGreaterThan(1.5);
  });
});

describe('the den shelf', () => {
  it('puts each keepsake that is hers and not yet there on the shelf, once, and says so in slot[2]', () => {
    const shelved = [];
    const scene = { add() {}, };
    const walk = { scene: { add() {} }, areaData: { colliders: [] } };
    void scene;
    let r = { keeps: N.KEEP_MOUSE, slot: [0, 0, 0] };
    const writes = [];
    const shelf = createShelf(walk, 0, () => r, (c) => { writes.push(c); r = { ...r, slot: r.slot.map((v, i) => (i === c.slot[0] ? c.slot[1] : v)) }; });
    expect(walk.areaData.colliders.length).toBe(1); // (the basket is solid)
    shelf.put();
    expect(writes.at(-1)).toEqual({ slot: [N.SLOT_SHELF, 1] });
    shelf.put();
    expect(writes.at(-1)).toEqual({ slot: [N.SLOT_SHELF, 1] }); // (nothing new)
    void shelved;
    shelf.dispose();
    expect(walk.areaData.colliders.length).toBe(0);
  });
});
