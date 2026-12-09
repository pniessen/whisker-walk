import { describe, it, expect } from 'vitest';
import { animateCat } from '../src/cat/animator.js';
import { buildCat } from '../src/cat/model.js';
import { restHead, markRest, REST_LOOK } from '../src/cat/restlook.js';
import { PRESETS, DRESSED, poseMeasure } from './helpers/catfingerprint.js';

// The rest pose at water or food has its own head and neck (cat/restlook.js);
// the pose name stays 'sniff'. game/avatar.js sets userData.restKind / restT.
const drinker = (b = 'tabby', look = undefined, kind = 'drink') => {
  const cat = buildCat(b, look); cat.userData.restKind = kind; return cat;
};
const heads = (cat, ts, reduced = false) => ts.map((t) => {
  animateCat(cat, 'sniff', t, 0, reduced);
  const h = cat.userData.parts.head; return { y: h.position.y, z: h.position.z, rx: h.rotation.x, rz: h.rotation.z };
});
const steps = (from, to, dt) => Array.from({ length: Math.round((to - from) / dt) }, (_, i) => from + i * dt);
const lowsOf = (xs) => xs.map((_, i) => i).filter((i) => i > 0 && i < xs.length - 1 && xs[i] < xs[i - 1] && xs[i] <= xs[i + 1]);

describe('the drinking and eating look (rest pose)', () => {
  const ref = buildCat('tabby'); animateCat(ref, 'follow', 1, 0, false);
  const [hx, hy, hz] = ref.userData.base.headPos;
  const SNIFF_Y = hy - 0.18, FLOOR_Y = 0.3; // today's sniff height; the nap's head (0.29) is the lowest any pose carries it

  it('laps at 3 to 5 Hz inside a burst and lifts between bursts, over 6 s', () => {
    const dt = 1 / 120, ts = steps(0, 6, dt), ys = heads(drinker(), ts).map((h) => h.y);
    const laps = lowsOf(ys).filter((i) => ys[i] < SNIFF_Y - 0.05).map((i) => ts[i]);
    expect(laps.length).toBeGreaterThan(8);
    const gaps = laps.slice(1).map((t, i) => t - laps[i]);
    const inBurst = gaps.filter((g) => g < 0.4);
    expect(inBurst.length).toBeGreaterThan(8);
    for (const g of inBurst) { expect(1 / g).toBeGreaterThanOrEqual(3); expect(1 / g).toBeLessThanOrEqual(5); }
    expect(gaps.some((g) => g > 0.55)).toBe(true); // a lift between bursts
    // in the lift the head is back at today's sniff height
    expect(Math.max(...ys)).toBeCloseTo(SNIFF_Y, 6);
    const run = 5 / REST_LOOK.lap;
    expect(heads(drinker(), [run + 0.5 * (REST_LOOK.cycle - run)])[0].y).toBeCloseTo(SNIFF_Y, 6);
  });

  it('bursts of 5 to 8 laps', () => {
    const counts = new Set();
    for (let k = 0; k < 8; k++) {
      const dys = steps(k * REST_LOOK.cycle, (k + 1) * REST_LOOK.cycle, 1 / 240).map((t) => restHead('drink', t, false).dy);
      const n = lowsOf(dys).length;
      expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(8);
      counts.add(n);
    }
    expect(counts.size).toBeGreaterThan(1); // the count varies
  });

  it('keeps the head between the sniff height and the floor, and the neck inside its reach', () => {
    for (const kind of ['drink', 'eat']) for (const reduced of [false, true]) {
      for (const h of heads(drinker('tabby', undefined, kind), steps(0, 12, 1 / 30), reduced)) {
        expect(h.y).toBeLessThanOrEqual(SNIFF_Y + 1e-9); expect(h.y).toBeGreaterThan(FLOOR_Y + 0.05);
        expect(h.z).toBeLessThanOrEqual(hz - 0.06 + 1e-9); expect(hz - h.z).toBeLessThan(0.2); // forward, never past 0.2 from rest
        expect(h.rx).toBeGreaterThan(0.5); expect(h.rx).toBeLessThan(0.9);
      }
    }
  });

  it('the paws, body and tail are exactly the plain sniff\'s (idle breathing and all); only the head moves', () => {
    const rest = (c) => { const p = c.userData.parts; return JSON.stringify([p.body.position, p.body.rotation, p.legs.map((l) => [l.position, l.rotation, l.scale]), p.tail.rotation, p.tailPivots.map((q) => q.rotation)]); };
    for (const b of ['tabby', 'digit']) for (const t of [0.1, 0.37, 0.9, 2.2, 4]) {
      const a = drinker(b), plain = buildCat(b);
      animateCat(a, 'sniff', t, 0, false); animateCat(plain, 'sniff', t, 0, false);
      expect(rest(a), b + ' ' + t).toBe(rest(plain));
    }
  });

  it('reduced motion gives one slow dip, no laps', () => {
    const ys = heads(drinker(), steps(0, 6, 1 / 30), true).map((h) => h.y);
    expect(lowsOf(ys).length).toBe(1);
    expect(Math.min(...ys)).toBeLessThan(SNIFF_Y - 0.05);
    expect(Math.abs(ys[0] - SNIFF_Y)).toBeLessThan(1e-6);
  });

  it('an eater takes small quick dips with the head tilted to one side', () => {
    const hs = heads(drinker('tabby', undefined, 'eat'), steps(0, 2, 1 / 60));
    expect(hs.every((h) => Math.abs(h.rz) > 0.1)).toBe(true);
    const n = lowsOf(hs.map((h) => h.y)).length;
    expect(n).toBeGreaterThanOrEqual(5); expect(n).toBeLessThanOrEqual(7); // 3 a second
    expect(Math.max(...hs.map((h) => SNIFF_Y - h.y))).toBeLessThan(0.1); // small
  });

  it("the real sniff is exactly today's pose", () => {
    for (const t of [0, 0.4, 1.3, 2.9]) {
      const c = buildCat('tabby'); animateCat(c, 'sniff', t, 0, false);
      const h = c.userData.parts.head;
      expect(h.position.toArray()).toEqual([hx, hy - 0.18, hz - 0.06]);
      expect(h.rotation.x).toBe(0.6 + Math.sin(t * 10) * 0.04);
      expect(h.rotation.y).toBe(0); expect(h.rotation.z).toBe(0);
    }
    const c = drinker(); c.userData.restKind = null; animateCat(c, 'sniff', 1.3, 0, false); // avatar clears it off a rest
    expect(c.userData.parts.head.rotation.x).toBe(0.6 + Math.sin(13) * 0.04);
  });

  it('hats, glasses, a cape and the neck ride the dipped head and stay above the ground', () => {
    for (const b of PRESETS) for (const look of [DRESSED, { ...DRESSED, body: 'cape' }]) {
      const c = drinker(b, look);
      for (const t of steps(0, 2.6, 0.2)) expect(poseMeasure(c, 'sniff', t).min, `${b} ${look.body} t ${t}`).toBeGreaterThanOrEqual(-0.01);
      // the hat and glasses are the head's children: they move with it
      const { head } = c.userData.parts;
      expect(head.children.length).toBeGreaterThan(0);
      animateCat(c, 'sniff', 0.5, 0, false);
      expect(head.position.y).toBeLessThan(c.userData.base.headPos[1] - 0.18);
    }
  });

  it('the game marks a rest at water or food only: not a nap, not a real sniff, not another pose', () => {
    const c = buildCat('tabby', undefined, { simple: true }), mark = (s, pose = 'sniff') => { markRest(c, s, pose); return [c.userData.restKind, c.userData.restT]; };
    expect(mark({ rest: { kind: 'drink', t: 1.5 } })).toEqual(['drink', 1.5]);
    expect(mark({ rest: { kind: 'eat', t: 0.2 } })).toEqual(['eat', 0.2]);
    expect(mark({ rest: { kind: 'nap', t: 1 } })).toEqual([null, undefined]);
    expect(mark({ rest: { kind: 'drink', t: 1 }, sniffTime: 0.5 })).toEqual([null, undefined]);
    expect(mark({ rest: { kind: 'drink', t: 1 } }, 'follow')).toEqual([null, undefined]);
    expect(mark({ rest: null })).toEqual([null, undefined]);
  });
});
