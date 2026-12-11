// The limits on the cue marks (src/cuemarks.js; owner 2026-12-10): at most two stars, nearby and in view, the current job's first; small and not
// growing with distance; at most one faint set of Call rings, none while a card is up; reduced motion still.
import './helpers/jobtools.js';
import { describe, it, expect, afterEach } from 'vitest';
import { PerspectiveCamera, Scene } from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { twinkle, STARS, STAR_RANGE, RING_RANGE, STAR_SIZE, RING_FAINT } from '../src/cuemarks.js';
import { callRings } from '../src/cuesigns.js';

stubCanvasDocument();
const realDocument = globalThis.document;
afterEach(() => { globalThis.document = realDocument; });

// the cat at the origin looking along -z, the camera a few metres behind
function setup() {
  const scene = new Scene(), camera = new PerspectiveCamera(60, 1.6, 0.1, 300), cat = { x: 0, z: 0 }, made = [];
  camera.position.set(0, 2.5, 5); camera.lookAt(0, 0.5, -3);
  const add = (m) => { scene.add(m.obj); made.push(m); return m; };
  const draw = () => {
    for (const m of made) m.update(0.1, cat);
    scene.updateMatrixWorld(); camera.updateMatrixWorld();
    scene.onBeforeRender(null, scene, camera, null);
  };
  const lit = (list) => list.map((m) => (m.obj.material ?? m.obj.children[0].material).visible);
  const done = () => { for (const m of made) m.dispose(); };
  return { scene, camera, cat, add, draw, lit, done };
}

describe('Twinkles', () => {
  it('only the two nearest the cat show, however many there are', () => {
    const t = setup();
    const all = [-7, -2, -6, -3, -5, -4, -1.5].map((z) => t.add(twinkle({ x: 0, z })));
    t.draw();
    expect(STARS).toBe(2);
    expect(t.lit(all)).toEqual([false, true, false, false, false, false, true]);
    t.done();
  });
  it('none past a few metres, and none behind the camera takes a place', () => {
    const t = setup();
    const all = [t.add(twinkle({ x: 0, z: -(STAR_RANGE + 0.5) })), t.add(twinkle({ x: 0, z: 7 })), t.add(twinkle({ x: 0, z: -3 }))];
    t.draw();
    expect(STAR_RANGE).toBeLessThanOrEqual(10);
    expect(t.lit(all)).toEqual([false, false, true]);
    t.done();
  });
  it("the current job's own is one of the two, before a nearer collectible", () => {
    const t = setup();
    const all = [t.add(twinkle({ x: 0, z: -2 })), t.add(twinkle({ x: 0, z: -3 })), t.add(twinkle({ x: 0, z: -6 }, { job: true }))];
    t.draw();
    expect(t.lit(all)).toEqual([true, false, true]);
    t.done();
  });
  it('a star its owner hid takes no place', () => {
    const t = setup();
    const all = [-2, -3, -4].map((z) => t.add(twinkle({ x: 0, z })));
    all[0].obj.visible = false;
    t.draw();
    expect(t.lit(all).slice(1)).toEqual([true, true]);
    t.done();
  });
  it('small, the same size from any distance, and a gentle swell', () => {
    const t = setup();
    const near = t.add(twinkle({ x: 0, z: -2 })), far = t.add(twinkle({ x: 0, z: -40 }));
    expect(STAR_SIZE).toBeLessThanOrEqual(0.6);
    let most = 0;
    for (let i = 0; i < 60; i++) { t.draw(); most = Math.max(most, near.obj.scale.x, far.obj.scale.x); }
    expect(most).toBeLessThanOrEqual(STAR_SIZE * 1.1);
    t.done();
  });
  it('holds still under reduced motion', () => {
    const t = setup();
    const m = t.add(twinkle({ x: 0, z: -2 }, { reduced: true }));
    for (let i = 0; i < 10; i++) { t.draw(); expect(m.obj.scale.x).toBe(STAR_SIZE); }
    t.done();
  });
});

describe('Call rings', () => {
  const at = (z) => () => ({ x: 0, y: 0, z });
  it('one set at most: the current step\'s, else the nearest', () => {
    const t = setup();
    const a = t.add(callRings(at(-3))), b = t.add(callRings(at(-9))), c = t.add(callRings(at(-6)));
    t.draw();
    expect(t.lit([a, b, c])).toEqual([true, false, false]);
    const job = t.add(callRings(at(-8), { job: true }));
    t.draw();
    expect(t.lit([a, b, c, job])).toEqual([false, false, false, true]);
    t.done();
  });
  it('none for a far caller', () => {
    const t = setup();
    const m = t.add(callRings(at(-(RING_RANGE + 1)), { job: true }));
    t.draw();
    expect(t.lit([m])).toEqual([false]);
    t.done();
  });
  it('faint and small, with no growth with distance', () => {
    const t = setup();
    const m = t.add(callRings(at(-14)));
    for (let i = 0; i < 40; i++) {
      t.draw();
      for (const r of m.obj.children) { expect(r.material.opacity).toBeLessThanOrEqual(RING_FAINT); expect(r.scale.x).toBeLessThanOrEqual(2.2); }
    }
    expect(RING_FAINT).toBeLessThanOrEqual(0.45);
    t.done();
  });
  it('none while a story card or a popup is up, back when it goes', async () => {
    const t = setup();
    const m = t.add(callRings(at(-3)));
    const page = (boxes) => ({ querySelectorAll: () => [{ getClientRects: () => ({ length: boxes }) }] });
    globalThis.document = page(1);
    t.draw();
    expect(t.lit([m])).toEqual([false]);
    globalThis.document = page(0); // (in the page but not shown)
    t.draw();
    expect(t.lit([m])).toEqual([true]);
    t.done();
  });
});
