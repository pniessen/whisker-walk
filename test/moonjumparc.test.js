// The Moon's jumps arc lower (the owner's play-test, 2026-12-10): about 40 % lower at the peak, just as slow and just as far,
// the camera holds still, and everything the old height reached is still reached.
import { describe, it, expect } from 'vitest';
import { placeArc } from '../src/placephysics.js';
import { BASE_POUNCE_ARC, pounceArc, hopOffset } from '../src/player.js';
import { climbArc, climbArcOffset } from '../src/climbarc.js';
import { CAMERA_FOLLOW } from '../src/world/moonlife.js';
import { startBound, stepBound, boundY, throughRing } from '../src/world/moonbound.js';
import { RING_GATES } from '../src/world/moonplan.js';

const OLD = { height: 1.4, time: 1.08 }; // the Moon's hop before this change
const DT = 1 / 60;
const spring = pounceArc({ skills: ['spring-paws'] });
const moon = placeArc(BASE_POUNCE_ARC, 'moon');

// a bound along +x from (x, z): every frame's spot and height
function fly(H, { x = 0, z = 0, speed = 4.7, T = moon.time } = {}) {
  const st = startBound({ x, z, dx: 1, dz: 0, speed, T, H });
  const frames = [{ x, y: 0, z }];
  for (let left = T - DT; !st.landed; left -= DT) {
    stepBound(st, DT, null, {}, Math.max(0, left));
    frames.push({ x: st.x, y: boundY(st), z: st.z });
  }
  return frames;
}

describe('the Moon\'s jump arc', () => {
  it('peaks at 0.84 m (it was 1.4 m), 40 % lower, and with Spring Paws at 2.16 m (it was 3.6 m)', () => {
    expect(moon.height).toBeCloseTo(0.84, 6);
    expect(moon.height / OLD.height).toBeCloseTo(0.6, 6);
    expect(placeArc(spring, 'moon').height).toBeCloseTo(2.16, 6);
    expect(hopOffset(moon.time / 2, moon)).toBeCloseTo(0.84, 6);
  });
  it('is as floaty as before: 1.08 s, still higher and 3.6 times slower than on Earth', () => {
    expect(moon.time).toBeCloseTo(OLD.time, 6);
    expect(moon.height).toBeGreaterThan(2 * BASE_POUNCE_ARC.height);
  });
  it('goes exactly as far, frame by frame, and lands on the same spot', () => {
    for (const speed of [4.2, 4.7, 8.6]) {
      const now = fly(moon.height, { speed });
      const was = fly(OLD.height, { speed });
      expect(now.map((f) => [f.x, f.z])).toEqual(was.map((f) => [f.x, f.z]));
      expect(now.at(-1).x).toBeCloseTo(speed * moon.time, 1);
    }
  });
  it('an E hop onto a perch (or down off one) arcs 40 % lower, in the same time, from and to the same spots', () => {
    for (const [rise, d] of [[0.5, 1], [1.5, 2], [3, 2], [3.2, 4], [-2, 3]]) {
      const from = { x: 0, y: 0, z: 0 };
      const to = { x: d, y: rise, z: 0 };
      const now = climbArc(from, to, moon);
      const was = climbArc(from, to, OLD);
      expect(now.apex / was.apex, `rise ${rise}, ${d} m`).toBeCloseTo(0.6, 6);
      expect(now.dur).toBeCloseTo(was.dur, 6);
      expect(climbArcOffset(now, 0)).toEqual(climbArcOffset(was, 0));
      // she still clears the top and comes down onto it
      if (rise > 0) expect(now.apex * 4).toBeGreaterThan(rise);
    }
  });
  it('the camera does not rise with the hop', () => {
    expect(CAMERA_FOLLOW).toBe(0);
  });
  it('a bound still flies through every ring gate, and Hagrid\'s gentler one through the first three, as before', () => {
    const through = (H, g) => {
      const f = fly(H, { x: g.x - 4.7 * moon.time / 2, z: g.z });
      return f.some((b, i) => i > 0 && throughRing(g, g.y, f[i - 1].x, f[i - 1].z, f[i - 1].y, b.x, b.z, b.y));
    };
    expect(RING_GATES.map((g) => through(moon.height, g))).toEqual([true, true, true, true, true]);
    const hag = placeArc(BASE_POUNCE_ARC, 'moon', 'hagrid');
    expect(RING_GATES.map((g) => through(hag.height, g))).toEqual([true, true, true, false, false]);
    // and each still needs about the same share of the jump: the hoops came down with it
    const need = RING_GATES.map((g) => (g.y - g.r) / moon.height);
    [0.29, 0.43, 0.57, 0.75, 0.93].forEach((share, i) => expect(need[i]).toBeCloseTo(share, 1));
  });
});
