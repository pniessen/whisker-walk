// Every open story step marks its place IN THE WORLD (story-findable, 2026-12-23; play-tests 15 to 17: "the pin was only on the minimap",
// "ferns and roots hide the goal", "no ring on the target"). One shared rule, for every story step in every world: a tall pale light on
// the thing (goalmark.js), seen over the plants beside it and not faded by the fog; the Call rings on the ground at the thing itself; and,
// only while it is off screen, one quiet pointer at the screen's edge (edgepointer.js). All gone at once when the step is done.
import { describe, it, expect, afterEach } from 'vitest';
import { readdirSync, existsSync } from 'node:fs';
import { Scene, Fog, Color, PerspectiveCamera } from 'three';
import { readSource } from './helpers/readsrc.js';
import { createStoryCues } from '../src/placestory/cuestory.js';
import { BEACON_HEIGHT, beaconLook } from '../src/placestory/goalmark.js';
import { setCuesForced } from '../src/cues.js';
import { edgePointer } from '../src/edgepointer.js';

afterEach(() => { setCuesForced(null); delete globalThis.document; });

const ROOT = new URL('../', import.meta.url);
const STORIES = readdirSync(new URL('src/placestory/', ROOT), { withFileTypes: true })
  .filter((d) => d.isDirectory() && existsSync(new URL(`src/placestory/${d.name}/cue.js`, ROOT)))
  .map((d) => d.name);
// The tallest the ferns, roots, logs, bushes and hedges a goal stands among reach, in any world (Redwood Fog's ferns and walk-along logs, the
// Canyon's rocks by the shelf, the hedges of the gardens): about 3 m. The light must stand well over that, so it is seen over them from the way.
const PLANT_TOP = 3;

const host = (/** @type {Scene} */ scene) => {
  const ctx = new Proxy({}, { get: (_t, k) => (k === 'createRadialGradient' ? () => ({ addColorStop() {} }) : () => {}), set: () => true });
  globalThis.document = /** @type {any} */ ({ createElement: () => ({ width: 0, height: 0, getContext: () => ctx }) }); // (a canvas that draws nothing: the Twinkle's)
  const session = { fx: { burst() {} }, cuePin: null, cueAsk: null, notice: null };
  const camera = new PerspectiveCamera(60, 1.5, 0.1, 500);
  return { session, host: { place: 'test', session, scene, ground: { y: () => 0 }, cat: { position: { x: 0, y: 0, z: 0 } }, reducedMotion: true, walk: { camera } } };
};
const light = (/** @type {Scene} */ scene) => /** @type {any} */ (scene.getObjectByName('cue:story-goal-light'));

describe('every story step with a place has a mark in the world', () => {
  it('finds the stories, and every step in their cue.js names a place (a goal or a thing to take)', () => {
    expect(STORIES.length).toBeGreaterThan(10);
    for (const s of STORIES) {
      const text = readSource(`src/placestory/${s}/cue.js`);
      if (/\bkey\s*:/.test(text)) expect(/\b(goal|take)\b/.test(text), s).toBe(true);
    }
  });

  for (const [what, cue] of /** @type {[string, any][]} */ ([
    ['a goal', { key: 'a', goal: { x: 30, z: 4 }, caller: { x: -5, z: 0 } }],
    ['a thing to take (the nearest)', { key: 'b', take: [{ x: 40, z: 0 }, { x: 22, z: 6 }], caller: { x: -5, z: 0 } }],
    ['only a caller', { key: 'c', caller: { x: 25, z: -3 } }],
  ])) {
    it(`${what}: the light stands on the thing, over the plants and clear of the fog, and the Call rings are on the ground there`, () => {
      const scene = new Scene();
      scene.fog = new Fog(0xb8c4c0, 12, 62); // (Redwood Fog's: the thickest)
      const { host: h } = host(scene);
      const eng = createStoryCues(h);
      eng.update(0.1, { x: 0, z: 0 }, cue);
      const thing = cue.goal ?? cue.take?.[1] ?? cue.caller;
      const b = light(scene);
      expect(b.visible).toBe(true);
      expect([b.position.x, b.position.z]).toEqual([thing.x, thing.z]);
      expect(b.scale.y).toBeGreaterThanOrEqual(BEACON_HEIGHT);
      expect(BEACON_HEIGHT).toBeGreaterThan(PLANT_TOP * 5);
      expect(b.material.fog).toBe(false); // (the fog cannot fade it out: play-test 17, the hook 33 m away in Redwood Fog)
      expect(b.material.opacity).toBeGreaterThan(0.25);
      const rings = scene.getObjectByName('cue:rings');
      expect(rings, 'the Call rings').toBeTruthy();
      expect([rings.position.x, rings.position.z]).toEqual([thing.x, thing.z]);
      eng.update(0.1, { x: 0, z: 0 }, null); // the step is done: gone at once
      expect(b.visible).toBe(false);
      eng.dispose();
    });
  }

  it('a moving goal (the jay) keeps the light on it', () => {
    const scene = new Scene();
    const { host: h } = host(scene);
    const eng = createStoryCues(h);
    eng.update(0.1, { x: 0, z: 0 }, { key: 'jay', goal: { x: 20, z: 0 } });
    eng.update(0.1, { x: 0, z: 0 }, { key: 'jay', goal: { x: 24, z: 9 } });
    expect([light(scene).position.x, light(scene).position.z]).toEqual([24, 9]);
    eng.dispose();
  });

  it('fades out as she comes onto the thing (the rings say it there), and is tuned to the world: warmer and stronger in bright mist', () => {
    const scene = new Scene();
    const { host: h } = host(scene);
    const eng = createStoryCues(h);
    eng.update(0.1, { x: 0, z: 0 }, { key: 'a', goal: { x: 2, z: 0 } });
    expect(light(scene).material.opacity).toBe(0);
    eng.dispose();
    const dim = new Scene(); dim.background = new Color(0x223344);
    const mist = new Scene(); mist.fog = new Fog(0xe8ece6, 10, 60);
    const a = beaconLook(dim), m = beaconLook(mist);
    expect(m.opacity).toBeGreaterThan(a.opacity);
    expect(m.color).not.toBe(a.color);
  });

  it('the edge pointer shows only while the goal is off screen, and a goal behind her points to the middle of a side', () => {
    /** @type {any[]} */ const kids = [];
    const mkEl = () => { const cls = new Set(); return { style: /** @type {Record<string, string>} */ ({}), className: '', textContent: '', id: '', setAttribute() {}, remove() {}, classList: { add: (/** @type {string} */ c) => cls.add(c), remove: (/** @type {string} */ c) => cls.delete(c), contains: (/** @type {string} */ c) => cls.has(c) } }; };
    const doc = { getElementById: () => null, createElement: mkEl, head: { appendChild() {} }, defaultView: null };
    const parent = /** @type {any} */ ({ ownerDocument: doc, clientWidth: 800, clientHeight: 600, appendChild: (/** @type {any} */ e) => kids.push(e) });
    const cam = new PerspectiveCamera(60, 800 / 600, 0.1, 500); cam.position.set(0, 2, 5); cam.lookAt(0, 1, 0); cam.updateMatrixWorld();
    const p = edgePointer(parent);
    p.update(cam, { x: 0, z: 0 }, { x: 0, z: -20 });
    expect(p.on).toBe(false); // ahead, on screen: no pointer
    p.update(cam, { x: 0, z: 0 }, { x: -3, z: 30 });
    expect(p.on).toBe(true);
    const m = /translate\(([\d.]+)px, ([\d.]+)px\)/.exec(kids[0].style.transform);
    expect(Number(m?.[1])).toBeLessThan(60); // the left side, where she should turn
    expect(Math.abs(Number(m?.[2]) - (64 + (600 - 54)) / 2)).toBeLessThan(2); // its middle, not a bottom corner
    p.update(cam, { x: 0, z: 0 }, null);
    expect(p.on).toBe(false);
  });
});
