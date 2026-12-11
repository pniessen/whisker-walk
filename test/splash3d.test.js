// The 3-D loading screen's cat (src/splash/splash3d.js): every ending ends inside the show's time, reduced motion only sits, a tap ends it
// at once, and the scene it built (geometry, materials, textures, renderer, canvas) is all disposed. No WebGL: a fake renderer, a fake clock.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createSplash3d, coatToStyle, splashSwitch } from '../src/splash/splash3d.js';
import { createButterfly, butterflyFlight } from '../src/splash/splashbutterfly.js';
import { BED, fromRim } from '../src/splash/splashbed.js';
import { readFileSync } from 'node:fs';
import { ENDINGS, DURATION, REDUCED_LEN, WALK, tumble, bumWiggle } from '../src/splash/splash3dposes.js';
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

// Owner, 2026-12-10: "the butterfly needs some beauty passes", and the nap gets a cat bed. Rows for both (no new test file).
const started = (/** @type {object} */ extra) => {
  const k = fakeKit(); const s = createSplash3d();
  s.start(/** @type {any} */ (k.host), k.opts(extra));
  const d = /** @type {NonNullable<typeof s.debug>} */ (s.debug);
  return { s, d, cat: d.cat, find: (/** @type {string} */ n) => /** @type {THREE.Object3D} */ (d.scene.getObjectByName(n)) };
};

describe('splash3d: the butterfly', () => {
  it('has fore and hind wings, more than one colour, and costs little', () => {
    const fly = createButterfly();
    const wings = fly.userData.wings;
    expect(wings.map((/** @type {any} */ w) => [w.userData.side, w.userData.hind])).toEqual([[1, false], [1, true], [-1, false], [-1, true]]);
    const geos = new Set(wings.map((/** @type {any} */ w) => w.children[0].geometry));
    expect(geos.size).toBe(2); // the left side is the right one mirrored
    for (const g of geos) {
      const c = /** @type {any} */ (g).attributes.color, colours = new Set();
      for (let i = 0; i < c.count; i++) colours.add([c.getX(i), c.getY(i), c.getZ(i)].map((v) => v.toFixed(2)).join());
      expect(colours.size).toBeGreaterThan(20); // a gradient, an edge, veins and spots
      expect(c.count).toBeLessThan(3000);
    }
  });
  it('folds its wings in depth, bobs unevenly, banks, and flies off into the distance', () => {
    const frames = [];
    for (let s = 0.05; s < 1.9; s += 1 / 60) frames.push(butterflyFlight(s, (f) => -f * 4));
    const flaps = frames.map((f) => f.flap);
    expect(Math.min(...flaps)).toBeLessThan(0.1); // wide open
    expect(Math.max(...flaps)).toBeGreaterThan(1.2); // nearly shut over its back
    const dips = frames.map((f) => f.y).filter((y, i, a) => i > 0 && i < a.length - 1 && y < a[i - 1] && y <= a[i + 1]);
    expect(dips.length).toBeGreaterThan(3);
    const banks = frames.map((f) => f.bank);
    expect(Math.max(...banks) - Math.min(...banks)).toBeGreaterThan(0.4);
    for (let i = 1; i < frames.length; i++) expect(Math.abs(frames[i].y - frames[i - 1].y)).toBeLessThan(0.06); // no jump
    expect(butterflyFlight(1.99, (f) => -f * 4).size).toBeLessThan(0.1); // not out like a light
  });
});

describe('splash3d: the nap in her bed', () => {
  it('only the nap has a bed', () => {
    for (const ending of [1, 2, 4]) { const r = started({ ending }); r.s.drawAt(2); expect(r.find('bed').visible).toBe(false); r.s.dispose(); }
  });
  it('the bed puffs in as she arrives, she is outside it then, and ends curled inside it', () => {
    const r = started({ ending: 3 }); const bed = r.find('bed');
    r.s.drawAt(0.1); expect(bed.visible).toBe(false);
    r.s.drawAt(WALK); expect(bed.visible).toBe(true);
    expect(r.cat.position.z - bed.position.z).toBeGreaterThan(1); // a step short of it
    r.s.drawAt(4);
    expect(Math.abs(r.cat.position.z - bed.position.z)).toBeLessThan(0.3);
    expect(r.cat.position.y).toBeGreaterThan(0.02); // on the cushion
    r.s.dispose();
  });
  it('circles twice and never passes through the rim (every frame, every part)', () => {
    const r = started({ ending: 3 }); const bed = r.find('bed'), v = new THREE.Vector3();
    let deepest = 0, turned = 0, last = 0;
    for (let f = 20; f <= 240; f++) {
      r.s.drawAt(f / 60); r.cat.updateMatrixWorld(true);
      turned += Math.abs(r.cat.rotation.y - last); last = r.cat.rotation.y;
      r.cat.traverseVisible((o) => {
        const m = /** @type {THREE.Mesh} */ (o);
        if (!m.isMesh) return;
        const p = m.geometry.attributes.position;
        for (let i = 0; i < p.count; i++) {
          v.fromBufferAttribute(p, i).applyMatrix4(m.matrixWorld);
          const d = Math.hypot(fromRim(v.x, v.z - bed.position.z), v.y - BED.tube * BED.puff);
          deepest = Math.max(deepest, BED.tube * 0.85 - d); // 0.85: a soft rim gives a little
        }
      });
    }
    expect(turned).toBeGreaterThanOrEqual(4 * Math.PI);
    expect(deepest).toBeLessThan(0.015);
    r.s.dispose();
  });
  it('the cushion gives as she settles, and comes up a little again', () => {
    const r = started({ ending: 3 }); const cushion = r.find('bed-cushion');
    const at = (/** @type {number} */ t) => { r.s.drawAt(t); return cushion.position.y; };
    const empty = at(WALK), deep = at(WALK + 2.25), rest = at(4);
    expect(deep).toBeLessThan(empty - 0.012);
    expect(rest).toBeLessThan(empty);
    expect(rest).toBeGreaterThan(deep);
    r.s.dispose();
  });
  it('reduced motion: she is already curled in the bed, and nothing moves', () => {
    const r = started({ ending: 3, reducedMotion: true });
    const snap = (/** @type {number} */ t) => { r.s.drawAt(t); return [r.cat.position.toArray(), r.cat.userData.parts.head.position.toArray()].flat(); };
    const a = snap(0);
    expect(r.find('bed').visible).toBe(true);
    expect(r.find('bed').scale.x).toBe(1);
    expect(Math.abs(r.cat.position.z - r.find('bed').position.z)).toBeLessThan(0.3);
    expect(snap(1)).toEqual(a);
    r.s.dispose();
  });
});

describe('the drawn loading screen: the butterfly and the bed', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  it('the near side of the rim is drawn over her, outside her moving group', () => {
    const walker = html.indexOf('<g id="walker">'), puff = html.indexOf('<g id="puff"');
    const beds = [...html.matchAll(/<g class="bed">/g)].map((m) => m.index);
    expect(beds).toHaveLength(2);
    expect(beds[0]).toBeLessThan(walker);
    expect(beds[1]).toBeGreaterThan(puff);
    expect(html.slice(puff, beds[1])).toMatch(/<\/g>\s*<\/g>\s*<!--/); // the walker is closed first
  });
  it('the butterfly has two wings a side from one drawing each', () => {
    expect(html.match(/href="#bffore"/g)).toHaveLength(2);
    expect(html.match(/href="#bfhind"/g)).toHaveLength(2);
  });
});
