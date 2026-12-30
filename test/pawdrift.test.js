import { describe, it, expect } from 'vitest';
import { animateCat } from '../src/cat/animator.js';
import { buildCat } from '../src/cat/model.js';
import { PLANT } from '../src/cat/planted.js';
import { SCENARIOS, SLOPES, measure, summary, makeCat, GROUND } from './helpers/pawdrift.js';

// Planted paws (src/cat/planted.js, look only): a paw that is on the ground stays where it was put. The cat is driven
// through the real pose code by a script that moves her as the game does (test/helpers/pawdrift.js), and each planted
// run of each paw is measured: how far the paw's spot on the ground strays (cm), in contact (the gait's stance, within
// GROUND of its standing height) and over the whole stance. BEFORE is what the same code gave with planted.js switched
// off (userData.plantOff), recorded when the pass was made; AFTER is what each case is held to now.

const CM = 0.01;
// [cat, kitten] worst drift in cm: before the pass (contact, whole stance) and the most each case may show now
const BEFORE = {
  'slow walk': { contact: [0.2, 0.2], whole: [0.2, 0.1] },
  walk: { contact: [0.2, 0.2], whole: [1.0, 0.4] },
  trot: { contact: [0.1, 0.2], whole: [0.8, 0.3] },
  run: { contact: [0.1, 0], whole: [1.0, 0.5] },
  'speeding up': { contact: [6.6, 3.2], whole: [6.6, 3.1] },
  stopping: { contact: [10.3, 4.4], whole: [13.9, 4.4] },
  'wide turn': { contact: [1.9, 0.7], whole: [3.7, 1.1] },
  'turn on the spot': { contact: [29.5, 15.5], whole: [29.5, 15.5] },
};
const AFTER = {
  'slow walk': { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  walk: { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  trot: { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  run: { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  'speeding up': { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  stopping: { contact: [0.1, 0.5], whole: [4.0, 0.7] },
  'wide turn': { contact: [0.1, 0.1], whole: [0.1, 0.1] },
  'turn on the spot': { contact: [0.1, 1.0], whole: [0.1, 1.0] },
};

describe('planted paws: the drift of a paw on the ground', () => {
  for (const sc of SCENARIOS) {
    it(`${sc.name}: at most a third of what it was, in contact and over the whole stance, cat and kitten`, () => {
      for (const [kit, name] of [[false, 'cat'], [true, 'kitten']]) {
        for (const mode of ['contact', 'whole']) {
          const worst = summary(measure(makeCat(kit), sc, mode === 'whole')).worst / CM;
          const i = +kit;
          expect(worst, `${name} ${sc.name} ${mode}`).toBeLessThanOrEqual(AFTER[sc.name][mode][i]);
          // the pass's own claim: a third of what it was (a case that was already under a millimetre or two just stays there)
          expect(worst, `${name} ${sc.name} ${mode} against before`).toBeLessThanOrEqual(Math.max(BEFORE[sc.name][mode][i] / 3, 0.1));
        }
      }
    });
  }

  it('at an ordinary walk on the flat the planted paws stay under 2 cm (a cat and a kitten)', () => {
    const walk = SCENARIOS.find((s) => s.name === 'walk');
    for (const kit of [false, true]) {
      for (const whole of [false, true]) expect(summary(measure(makeCat(kit), walk, whole)).worst).toBeLessThan(0.02);
    }
  });

  it('the switch: with planted.js off the cat is posed as before (the old drift comes back)', () => {
    const spot = SCENARIOS.find((s) => s.name === 'turn on the spot');
    expect(summary(measure(makeCat(false, true), spot)).worst).toBeGreaterThan(0.2); // a paw dragged round on the ground
    expect(makeCat(false, true).userData.plant).toBeUndefined();
  });
});

describe('planted paws: slopes', () => {
  // cm, [cat, kitten]: the same walk and stop up and down a slope of about 11 degrees, before the pass (contact, whole stance)
  const SLOPE_BEFORE = { 'walk uphill': { contact: [0.3, 0.4], whole: [1.1, 0.5] }, 'walk downhill': { contact: [0.1, 0.2], whole: [1.6, 0.8] }, 'stopping downhill': { contact: [10.5, 4.8], whole: [14.2, 4.8] } };
  for (const sc of SLOPES) {
    it(`${sc.name}: in contact at most a third of what it was (or half a centimetre), and no worse over the whole stance`, () => {
      for (const [kit, name] of [[false, 'cat'], [true, 'kitten']]) {
        const contact = summary(measure(makeCat(kit), sc)).worst / CM, whole = summary(measure(makeCat(kit), sc, true)).worst / CM;
        expect(contact, `${name} ${sc.name}`).toBeLessThanOrEqual(Math.max(SLOPE_BEFORE[sc.name].contact[+kit] / 3, 0.5));
        // the held paw's own height over a tilted group (the arc of the leg) moves it along the ground a centimetre: no worse than before
        expect(whole, `${name} ${sc.name} whole`).toBeLessThanOrEqual(SLOPE_BEFORE[sc.name].whole[+kit] + 0.2);
        expect(summary(measure(makeCat(kit), sc)).minY, `${name} ${sc.name} clearance`).toBeGreaterThan(-0.005);
      }
    });
  }
});

describe('planted paws: the legs stay smooth and the ground stays under them', () => {
  it('no leg turns more in a frame than the gait itself does, through every speed change (a bit of room for a step)', () => {
    // the old gait's own fastest frame, per scenario, with 25% and 0.05 rad of room
    for (const sc of SCENARIOS) {
      for (const kit of [false, true]) {
        const before = measure(makeCat(kit, true), sc).maxStep, after = measure(makeCat(kit), sc).maxStep;
        expect(after, `${kit ? 'kitten' : 'cat'} ${sc.name}`).toBeLessThanOrEqual(before * 1.25 + 0.05);
        expect(after, `${kit ? 'kitten' : 'cat'} ${sc.name}`).toBeLessThan(0.65);
      }
    }
  });

  it('a paw never goes below the ground (to half a centimetre), whatever the motion', () => {
    for (const sc of SCENARIOS) {
      for (const kit of [false, true]) expect(measure(makeCat(kit), sc).minY, `${kit ? 'kitten' : 'cat'} ${sc.name}`).toBeGreaterThan(-0.005);
    }
  });

  it('a stop ends with all four paws placed at home, level and still', () => {
    const cat = makeCat();
    const legs = cat.userData.parts.legs;
    for (const sc of [SCENARIOS.find((s) => s.name === 'stopping')]) measure(cat, sc);
    // measure() ends 1.5 s after the stop began: the last paw is down and the legs stand as a standing cat's do
    for (const leg of legs.slice(0, 4)) {
      expect(Math.abs(leg.rotation.x), 'fore-aft').toBeLessThan(0.02);
      expect(Math.abs(leg.rotation.z), 'sideways').toBeLessThan(0.02);
    }
    for (const L of cat.userData.plant.paws) expect(L.s, 'held').toBe(0);
  });

  it('a standing cat that has never moved is posed exactly as before (nothing is written)', () => {
    const a = buildCat('tabby'), b = buildCat('tabby');
    b.userData.plantOff = true;
    for (let k = 0; k < 30; k++) { animateCat(a, 'follow', 5 + k / 60, 0, false); animateCat(b, 'follow', 5 + k / 60, 0, false); }
    a.userData.parts.legs.forEach((leg, i) => {
      expect(leg.rotation.x).toBe(b.userData.parts.legs[i].rotation.x);
      expect(leg.rotation.z).toBe(b.userData.parts.legs[i].rotation.z);
    });
  });
});

describe('planted paws: what must not change', () => {
  it('her speed and place are the script\'s own: animateCat never moves or turns the group', () => {
    for (const sc of SCENARIOS) {
      const on = measure(makeCat(), sc), off = measure(makeCat(false, true), sc);
      expect(on.endX, sc.name).toBe(off.endX);
      expect(on.endZ, sc.name).toBe(off.endZ);
      expect(on.endYaw, sc.name).toBe(off.endYaw);
    }
  });

  it('a walk the group\'s position does not follow (a test pose) is left to the gait, as before', () => {
    const a = buildCat('tabby'), b = buildCat('tabby');
    b.userData.plantOff = true;
    for (let k = 0; k < 120; k++) {
      const t = 10 + k / 60, speed = k < 90 ? 1.4 : 0; // walks in place, then stops
      animateCat(a, 'follow', t, speed, false); animateCat(b, 'follow', t, speed, false);
      a.userData.parts.legs.forEach((leg, i) => {
        expect(leg.rotation.x, `leg ${i} frame ${k}`).toBe(b.userData.parts.legs[i].rotation.x);
        expect(leg.rotation.z, `leg ${i} frame ${k}`).toBe(b.userData.parts.legs[i].rotation.z);
      });
    }
  });

  it('the body, head and tail are posed as before while she walks (only the legs are held)', () => {
    const walk = SCENARIOS.find((s) => s.name === 'walk');
    const posed = (off) => {
      const cat = makeCat(false, off);
      measure(cat, walk);
      const p = cat.userData.parts;
      return [p.body.position.y, p.body.rotation.x, p.body.rotation.z, p.head.position.x, p.head.position.y, p.head.position.z, p.head.rotation.y, p.tail.rotation.x];
    };
    expect(posed(false)).toEqual(posed(true));
  });

  it('reduced motion stays calm: no lift or weight shift added to a step, and the paws are still held', () => {
    for (const sc of SCENARIOS) {
      const cat = makeCat();
      const legs = cat.userData.parts.legs;
      const turn = sc.name === 'turn on the spot';
      let maxBend = 0, maxRoll = 0;
      // the same script as measure(), with reduced motion
      cat.position.set(0, 0, 0); cat.rotation.y = 0;
      for (let k = 0; k < sc.secs * 60; k++) {
        const t = k / 60, speed = sc.speed(t);
        cat.rotation.y += sc.turn(t) / 60;
        cat.position.x -= Math.sin(cat.rotation.y) * speed / 60;
        cat.position.z -= Math.cos(cat.rotation.y) * speed / 60;
        animateCat(cat, 'follow', 100 + t, speed, true);
        if (turn) for (const leg of legs.slice(0, 4)) maxBend = Math.max(maxBend, leg.userData.stride?.w ?? 0);
        if (speed < 0.1) maxRoll = Math.max(maxRoll, Math.abs(cat.userData.parts.body.rotation.z));
      }
      // a standing paw's step lifts nothing, and her body does not roll over the planted side
      expect(maxBend, sc.name).toBeLessThan(0.05);
      expect(maxRoll, sc.name).toBeLessThan(PLANT.shift / 2);
    }
  });

  it('a crowd cat (a simple build) keeps its simpler walk: planted.js leaves it alone', () => {
    const crowd = buildCat('tabby', undefined, { simple: true });
    for (let k = 0; k < 60; k++) animateCat(crowd, 'follow', 3 + k / 60, 1.4, false);
    expect(crowd.userData.plant).toBeUndefined();
  });

  it('GROUND is the contact height the numbers above are measured at', () => {
    expect(GROUND).toBe(0.012);
  });
});
