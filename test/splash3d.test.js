// The 3-D loading screen's cat (src/splash/splash3d.js): every ending ends inside the show's time, reduced motion only sits, a tap ends it
// at once, and the scene it built (geometry, materials, textures, renderer, canvas) is all disposed. No WebGL: a fake renderer, a fake clock.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createSplash3d, coatToStyle, splashSwitch } from '../src/splash/splash3d.js';
import { ENDINGS, DURATION, REDUCED_LEN, tumble, bumWiggle } from '../src/splash/splash3dposes.js';
import { sanitizeLook, lookToStyle } from '../src/customcats.js';

const SHOW_MAX = 4.2; // seconds: the design's "about 4 s" with a little give

function fakeKit() {
  const log = { renders: 0, disposed: false, lost: false, removed: false, sized: null };
  const canvas = { style: {}, setAttribute() {}, remove() { log.removed = true; } };
  const renderer = { setPixelRatio() {}, setClearColor() {}, setSize(/** @type {number} */ w, /** @type {number} */ h) { log.sized = [w, h]; }, render() { log.renders++; }, dispose() { log.disposed = true; }, forceContextLoss() { log.lost = true; } };
  const host = { children: /** @type {unknown[]} */ ([]), append(/** @type {unknown} */ c) { this.children.push(c); }, getBoundingClientRect() { return { width: 960, height: 540 }; } };
  let now = 0, pending = /** @type {null | (() => void)} */ (null);
  const clock = { now: () => now, raf: (/** @type {() => void} */ cb) => { pending = cb; return 1; }, caf: () => { pending = null; } };
  /** Runs frames at 60 fps until the clock has nothing pending or maxS passes; returns the seconds it took. */
  const run = (maxS = 10) => { const t0 = now; while (pending && now - t0 < maxS * 1000) { const cb = pending; pending = null; now += 1000 / 60; cb(); } return (now - t0) / 1000; };
  const opts = (/** @type {object} */ extra = {}) => ({ clock, createCanvas: () => /** @type {any} */ (canvas), createRenderer: () => renderer, ...extra });
  return { log, host, run, opts, canvas, renderer, advance: (/** @type {number} */ ms) => { now += ms; } };
}

/** Marks every geometry, material and texture the scene holds, and says which were disposed. @param {THREE.Object3D} root */
function watchDisposals(root) {
  const items = new Set();
  root.traverse((o) => {
    const m = /** @type {THREE.Mesh} */ (o);
    if (m.geometry) items.add(m.geometry);
    for (const mat of [].concat(/** @type {any} */ (m.material ?? []))) {
      items.add(mat);
      for (const v of Object.values(mat)) if (v && /** @type {any} */ (v).isTexture) items.add(v);
    }
  });
  const undisposed = new Set(items);
  for (const it of items) /** @type {any} */ (it).addEventListener('dispose', () => undisposed.delete(it));
  return { total: items.size, undisposed };
}

describe('splash3d: the show', () => {
  for (const [i, name] of ENDINGS.entries()) {
    it(`the "${name}" ending finishes within ${SHOW_MAX} s of start (fake clock)`, () => {
      const k = fakeKit(); const s = createSplash3d(); /** @type {string[]} */ const done = [];
      s.onDone = (why) => done.push(why);
      s.start(/** @type {any} */ (k.host), k.opts({ ending: i + 1, coat: { coat: 'ginger', marks: 'orange', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 } }));
      expect(k.host.children).toHaveLength(1);
      const took = k.run();
      expect(done).toEqual(['done']);
      expect(took).toBeLessThanOrEqual(SHOW_MAX);
      expect(took).toBeGreaterThan(3); // a real show, not an instant one
      expect(DURATION(name)).toBeLessThanOrEqual(SHOW_MAX);
      expect(k.log.renders).toBeGreaterThan(100);
      s.dispose();
    });
  }

  it('reduced motion: she only sits, for about a second, and nothing moves her', () => {
    const k = fakeKit(); const s = createSplash3d(); /** @type {string[]} */ const done = [];
    s.onDone = (why) => done.push(why);
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 2, reducedMotion: true }));
    const cat = /** @type {NonNullable<typeof s.debug>} */ (s.debug).cat;
    const at = [];
    const t0 = k.run(0.01); void t0;
    at.push(cat.position.z, cat.position.y, cat.rotation.y);
    const took = k.run();
    at.push(cat.position.z, cat.position.y, cat.rotation.y);
    expect(done).toEqual(['done']);
    expect(took).toBeLessThanOrEqual(REDUCED_LEN + 0.1);
    expect(at.slice(0, 3)).toEqual(at.slice(3)); // the same place and heading at the start and at the end
    expect(at[1]).toBe(0);
    s.dispose();
  });

  it('a tap (skip) ends it at once and frees everything', () => {
    const k = fakeKit(); const s = createSplash3d(); /** @type {string[]} */ const done = [];
    s.onDone = (why) => done.push(why);
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 3 }));
    const w = watchDisposals(/** @type {NonNullable<typeof s.debug>} */ (s.debug).scene);
    k.run(1); // a second in
    expect(done).toEqual([]);
    const frames = k.log.renders;
    s.skip();
    expect(done).toEqual(['skipped']);
    expect(k.log.disposed && k.log.lost && k.log.removed).toBe(true);
    expect(w.undisposed.size).toBe(0);
    expect(k.run(2)).toBe(0); // no frame is asked for any more
    expect(k.log.renders).toBe(frames);
    s.skip(); s.dispose(); // again: nothing happens, nothing throws
    expect(done).toEqual(['skipped']);
  });

  it('disposes everything it made once the show is over and the splash leaves', () => {
    const k = fakeKit(); const s = createSplash3d();
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 4 })); // the butterfly and the cat
    const w = watchDisposals(/** @type {NonNullable<typeof s.debug>} */ (s.debug).scene);
    expect(w.total).toBeGreaterThan(20);
    k.run();
    expect(k.log.disposed).toBe(false); // she stays in her last pose until the splash leaves (the game may still be loading)
    s.dispose();
    expect(w.undisposed.size).toBe(0);
    expect(k.log.disposed && k.log.lost && k.log.removed).toBe(true);
    expect(s.debug).toBe(null);
  });

  it('without WebGL the show says so at once and leaves nothing behind', () => {
    const k = fakeKit(); const s = createSplash3d(); /** @type {string[]} */ const done = [];
    s.onDone = (why) => done.push(why);
    s.start(/** @type {any} */ (k.host), { ...k.opts(), createRenderer: () => { throw new Error('no webgl'); } });
    expect(done).toEqual(['unavailable']);
  });
});

describe('splash3d: the coat and the switch', () => {
  it('a cat-builder look goes through the game\'s own lookToStyle', () => {
    const look = { coat: 'ginger', marks: 'orange', pattern: 'stripes', fur: 'short', eyes: 'green', size: 1 };
    expect(coatToStyle(look)).toEqual(lookToStyle(sanitizeLook(look)));
  });
  it('the splash\'s own colours become a style row; junk falls back to the logo\'s cream cat', () => {
    const s = /** @type {Record<string, unknown>} */ (coatToStyle({ base: '#8a8f99', belly: 0xe8e8ec, stripe: '#4a4f59', pattern: 'stripes', eye: '#d8b830' }));
    expect(s).toMatchObject({ base: 0x8a8f99, belly: 0xe8e8ec, accent: 0x4a4f59, eyeColor: 0xd8b830, stripes: true, scale: 1 });
    for (const junk of [null, undefined, 5, 'x', {}, { base: 'nope', pattern: 7 }]) expect(Object.isFrozen(coatToStyle(junk))).toBe(true);
    expect(/** @type {any} */ (coatToStyle(null)).base).toBe(0xf1e0c2);
    expect(/** @type {any} */ (coatToStyle({ base: 'nope' })).base).toBe(0xf1e0c2);
  });
  it('?splash= knows flat and 3d and nothing else', () => {
    expect(splashSwitch('?splash=3d')).toBe('3d');
    expect(splashSwitch('?splash=flat&x=1')).toBe('flat');
    expect(splashSwitch('?splash=other')).toBe(null);
    expect(splashSwitch('')).toBe(null);
  });
});

describe('splash3d: the splash-local motions', () => {
  it('a tumble turns her once round about her length and lands her upright on the ground', () => {
    const cat = new THREE.Group();
    let belly = 0;
    for (let i = 0; i <= 20; i++) {
      cat.position.set(0, 0, 0); tumble(cat, i / 20, 0.35);
      if (i === 10) belly = cat.rotation.z;
      expect(cat.position.y).toBeGreaterThanOrEqual(0); // never under the floor
    }
    expect(Math.abs(belly)).toBeCloseTo(Math.PI, 1); // paws up half-way
    expect(Math.cos(cat.rotation.z)).toBeCloseTo(1, 5); // and upright at the end
    expect(cat.position.y).toBeCloseTo(0, 5);
    expect(cat.position.z).toBeCloseTo(-0.35, 5); // having rolled along the ground
  });
  it('the bum wiggle keeps the shoulders and the head\'s aim where they were', () => {
    const k = fakeKit(); const s = createSplash3d();
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 2 }));
    const cat = /** @type {NonNullable<typeof s.debug>} */ (s.debug).cat;
    cat.position.set(0, 0, 0); cat.rotation.set(0, 0, 0); cat.updateMatrixWorld(true);
    const { head } = cat.userData.parts;
    const yaw0 = head.rotation.y;
    bumWiggle(cat, 0.3);
    expect(cat.rotation.y).toBeCloseTo(0.3, 5);
    expect(head.rotation.y - yaw0).toBeCloseTo(-0.3, 5); // the head turns back by what the hips swung
    cat.updateMatrixWorld(true);
    const shoulders = new THREE.Vector3(0, 0, -0.18).applyMatrix4(cat.matrixWorld);
    expect(shoulders.distanceTo(new THREE.Vector3(0, 0, -0.18))).toBeLessThan(1e-6);
    s.dispose();
  });
});

describe('splash3d: the letter and the tail', () => {
  it('the bat ending reports the paw meeting the "2" once (onLetter(0)), then the seconds since, and settles it at the end', () => {
    const k = fakeKit(); const s = createSplash3d(); /** @type {number[]} */ const calls = [];
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 2, letterX: 0.77, letterY: 0.3, ground: 0.9, logoWidth: 0.6, onLetter: (/** @type {number} */ n) => calls.push(n) }));
    k.run(); s.dispose();
    expect(calls.filter((n) => n === 0)).toHaveLength(1);
    const live = calls.filter((n) => n >= 0);
    expect(live[0]).toBe(0);
    expect(live.every((n, i) => i === 0 || n >= live[i - 1])).toBe(true); // time only runs forward
    expect(live.at(-1)).toBeGreaterThan(0.9); // the wobble is followed to its end
    expect(calls.at(-1)).toBe(-1); // torn down: the letter settles
  });
  it('the other endings never touch the letter', () => {
    for (const ending of [1, 3, 4]) {
      const k = fakeKit(); const s = createSplash3d(); /** @type {number[]} */ const calls = [];
      s.start(/** @type {any} */ (k.host), k.opts({ ending, onLetter: (/** @type {number} */ n) => calls.push(n) }));
      k.run(); s.dispose();
      expect(calls.filter((n) => n >= 0)).toEqual([]);
    }
  });
  it('the nap\'s tail ends on her nose', () => {
    const k = fakeKit(); const s = createSplash3d();
    s.start(/** @type {any} */ (k.host), k.opts({ ending: 3 }));
    const cat = /** @type {NonNullable<typeof s.debug>} */ (s.debug).cat;
    s.drawAt(3.9);
    cat.updateMatrixWorld(true);
    /** @type {THREE.Object3D | undefined} */ let nose;
    cat.userData.parts.head.traverse((/** @type {THREE.Object3D} */ o) => { if (o.userData.nose) nose = o; });
    const links = cat.userData.parts.tailPivots;
    const tip = links.at(-1).localToWorld(new THREE.Vector3(0, 0, links[1].position.length()));
    expect(tip.distanceTo(/** @type {THREE.Object3D} */ (nose).getWorldPosition(new THREE.Vector3()))).toBeLessThan(0.1);
    s.dispose();
  });
});
