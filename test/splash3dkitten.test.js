// The 3-D loading screen's kitten (src/splash/splash3dkitten.js): the game's kitten body at kitten size, in a coat that goes with hers,
// a step behind her, and doing something in each of the four endings.
import { describe, it, expect } from 'vitest';
import { kittenStyle } from '../src/splash/splash3d.js';
import { buildKitten, poseKitten, BEHIND } from '../src/splash/splash3dkitten.js';
import { ENDINGS, WALK, DURATION } from '../src/splash/splash3dposes.js';
import { KITTEN_LOOK } from '../src/kitten.js';
import { BED } from '../src/splash/splashbed.js';

const COAT = { base: '#e8923c', belly: '#f8e8cf', stripe: '#b35a18', pattern: 'stripes', eye: '#4e9440' };
const ST = { startZ: -1.5, stopZ: 0.5, letterZ: 1, flyZ: (f) => f };
const STOP = 0.5;

describe('the 3-D kitten', () => {
  it('is the game kitten body at kitten size, with a bigger head and a short tail', () => {
    const k = buildKitten(kittenStyle(COAT));
    expect(k.scale.x).toBeCloseTo(KITTEN_LOOK.size, 5);
    expect(k.userData.parts.head.scale.x).toBeGreaterThan(1);
    expect(k.userData.parts.tail.scale.x).toBeLessThan(1);
  });
  it('wears her coat lightened, always as a tabby; the cream tabby when hers is dark', () => {
    const s = kittenStyle(COAT);
    expect(s.base).toBeGreaterThan(0xe8923c);
    expect(s.stripes).toBe(true);
    expect(kittenStyle({ ...COAT, base: '#2e2a2a' }).base).toBe(0xf1e0c2);
  });
  it('trots in behind her and stops a step behind where she stops', () => {
    const k = buildKitten(kittenStyle(COAT));
    poseKitten(k, 'wave', 0, ST, STOP);
    expect(k.position.z).toBeLessThan(ST.startZ + 0.1); // behind her start (she walks toward +z here)
    poseKitten(k, 'wave', WALK + 0.2, ST, STOP);
    expect(k.position.z).toBeCloseTo(STOP - BEHIND, 5);
  });
  it('does something different in each ending, and is on its feet again at the end', () => {
    const k = buildKitten(kittenStyle(COAT));
    const seen = new Set();
    for (const e of ENDINGS) {
      const at = (t) => { poseKitten(k, e, t, ST, STOP); return [k.position.x, k.position.y, k.position.z, k.rotation.y, k.rotation.z].map((v) => Math.round(v * 1000)).join(); };
      seen.add(at(WALK + 1.5) + '|' + at(WALK + 2.3));
      poseKitten(k, e, DURATION(e), ST, STOP);
      expect(Math.abs(k.rotation.z)).toBeLessThan(0.01); // not left on its back
    }
    expect(seen.size).toBe(ENDINGS.length);
  });
  it('the bat ending: the kitten pounces after she bats (1.25 s) and has toppled over by 2.3 s', () => {
    const k = buildKitten(kittenStyle(COAT));
    poseKitten(k, 'bat', WALK + 1.0, ST, STOP);
    const before = k.position.z;
    poseKitten(k, 'bat', WALK + 1.9, ST, STOP);
    expect(k.position.y).toBeGreaterThan(0.05); // in the air
    expect(k.position.z).toBeGreaterThan(before); // toward the letter
    poseKitten(k, 'bat', WALK + 2.35, ST, STOP);
    expect(Math.abs(k.rotation.z)).toBeGreaterThan(0.5); // rolling
  });
  it('the nap: it curls up just outside her bed, on its own side of it, animated or still', () => {
    const k = buildKitten(kittenStyle(COAT));
    const outside = ST.stopZ - BED.r - BED.tube; // the bed's middle is the stage's stopZ; she walks toward +z here
    for (const [t, reduced] of /** @type {const} */ ([[DURATION('nap'), false], [0, true]])) {
      poseKitten(k, 'nap', t, ST, STOP + 1, reduced);
      expect(k.position.z).toBeLessThan(outside - 0.1);
      expect(k.position.z).toBeGreaterThan(outside - 0.4);
    }
  });
  it('reduced motion: it simply sits behind her', () => {
    const k = buildKitten(kittenStyle(COAT));
    poseKitten(k, 'wave', 0, ST, STOP, true);
    expect(k.position.z).toBeCloseTo(STOP - BEHIND, 5);
    expect(k.rotation.y).toBe(0);
  });
});
