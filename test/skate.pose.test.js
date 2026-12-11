// The riding pose (src/skate/boardpose.js, ?skate=1) on real built cats, posed through animateCat as the walk does: paws on the deck, nothing through the board, the lean,
// the kick-push, the trick clock's shapes and reduced motion.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { canvasStub } from './helpers/growriver.js';

vi.stubGlobal('document', canvasStub);
const { buildCat } = await import('../src/cat/model.js');
const { animateCat } = await import('../src/cat/animator.js');
const { installCatLife } = await import('../src/cat/catlife.js');
const { applyBoardPose, ridePhase, pawLow, RIDE_POSE } = await import('../src/skate/boardpose.js');
const { createBoard } = await import('../src/skate/boardsim.js');
const { DECK_TOP } = await import('../src/skate/boardmesh.js');

installCatLife(); // as the game draws her: the idle life, the head, the tail's mood

const BREEDS = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'ribbonkit', 'digit'];
const board = (o = {}) => ({ ...createBoard({ x: 0, z: 0, heading: 0 }), ...o });

/** Her cat on the deck (the deck top at y = DECK_TOP, nose to -z), posed as the walk poses a rider. */
function ride(cat, b, t = 5, opts = {}) {
  cat.userData.rideDo = (c, tt) => applyBoardPose(c, b, tt, opts);
  animateCat(cat, 'follow', t, 0, !!opts.reducedMotion);
  cat.position.set(0, DECK_TOP, 0);
  cat.updateMatrixWorld(true);
  return cat;
}
const paws = (cat) => cat.userData.parts.legs.map((leg) => {
  const box = new THREE.Box3();
  for (const m of leg.children.slice(1)) box.expandByObject(m, true);
  return { low: box.min.y, at: box.getCenter(new THREE.Vector3()) };
});
/** The lowest point of everything on her but her legs. */
function lowest(cat) {
  const legs = new Set(cat.userData.parts.legs);
  const box = new THREE.Box3();
  for (const child of cat.children) if (!legs.has(child) && child.visible) box.expandByObject(child, true);
  return box.min.y;
}

describe('the stance', () => {
  it.each(BREEDS)('%s: each paw is on the deck, and nothing is through it', (breed) => {
    for (const worn of [undefined, { head: 'tophat', body: 'cape', feet: 'sneakers' }]) {
      const cat = buildCat(breed, worn);
      for (const b of [board(), board({ v: 5.6 })]) {
        for (let t = 0.7; t < 12; t += 1.9) {
          ride(cat, b, t, { pushing: false });
          for (const [i, p] of paws(cat).entries()) {
            expect(Math.abs(p.low - DECK_TOP), `${breed} paw ${i}`).toBeLessThanOrEqual(0.02);
            expect(Math.abs(p.at.x), `${breed} paw ${i} across`).toBeLessThanOrEqual(0.17);
            expect(Math.abs(p.at.z), `${breed} paw ${i} along`).toBeLessThanOrEqual(0.36);
          }
          expect(lowest(cat), breed).toBeGreaterThan(DECK_TOP - 0.02);
        }
      }
    }
  });
  it('the back is low, the head up, the tail out behind', () => {
    const plain = buildCat('tabby');
    animateCat(plain, 'follow', 5, 0);
    const cat = ride(buildCat('tabby'), board(), 5, { pushing: false });
    const { body, head, tail } = cat.userData.parts;
    expect(body.position.y).toBeLessThan(plain.userData.parts.body.position.y - 0.025);
    expect(head.rotation.x).toBeGreaterThan(plain.userData.parts.head.rotation.x);
    expect(tail.rotation.x).toBeCloseTo(RIDE_POSE.tailX, 5);
    const ears = (c) => c.userData.parts.earL.rotation.z;
    expect(ears(ride(buildCat('tabby'), board({ v: 5.6 }), 5, { pushing: false }))).toBeGreaterThan(ears(cat) + 0.1);
  });
});

describe('the lean', () => {
  it('the body tilts into a turn in proportion to lean and the tail swings the other way', () => {
    const at = (lean) => {
      const cat = ride(buildCat('tabby'), board({ lean, v: 3 }), 5, { pushing: false });
      const { body, tailPivots } = cat.userData.parts;
      const top = new THREE.Vector3(0, 1, 0).applyEuler(body.rotation);
      const tip = tailPivots[tailPivots.length - 1].getWorldPosition(new THREE.Vector3());
      return { roll: body.rotation.z, topX: top.x, tipX: tip.x };
    };
    const [straight, half, left, right] = [at(0), at(0.5), at(1), at(-1)];
    expect(left.roll - straight.roll).toBeCloseTo(2 * (half.roll - straight.roll), 5);
    // turning left (lean > 0) is her -x: the body's top goes there, the tail's tip to +x
    expect(left.topX).toBeLessThan(-0.1);
    expect(right.topX).toBeGreaterThan(0.1);
    expect(left.tipX).toBeGreaterThan(straight.tipX + 0.08);
    expect(right.tipX).toBeLessThan(straight.tipX - 0.08);
    expect(ridePhase(board({ lean: 1, v: 3 }), 5)).toBe('lean');
  });
  it('paws stay on the deck through a carve and a wobble', () => {
    for (const b of [board({ lean: 1, v: 5 }), board({ lean: -1, v: 5 }), board({ mode: 'wobble', t: 0.06 }), board({ mode: 'wobble', t: 0.17 })]) {
      for (const breed of ['tabby', 'mainecoon']) {
        const cat = ride(buildCat(breed), b);
        for (const p of paws(cat)) expect(Math.abs(p.low - DECK_TOP)).toBeLessThanOrEqual(0.02);
        expect(lowest(cat)).toBeGreaterThan(DECK_TOP - 0.02);
      }
    }
  });
  it('a wobble sways from side to side', () => {
    const roll = (t) => ride(buildCat('tabby'), board({ mode: 'wobble', t })).userData.parts.body.rotation.z;
    expect(ridePhase(board({ mode: 'wobble' }), 0)).toBe('wobble');
    expect(roll(Math.PI / 2 / RIDE_POSE.wobbleRate)).toBeGreaterThan(0.05);
    expect(roll((3 * Math.PI) / 2 / RIDE_POSE.wobbleRate)).toBeLessThan(-0.05);
  });
});

describe('the kick-push', () => {
  const slow = board({ v: 1.5 });
  const mid = RIDE_POSE.push.every * RIDE_POSE.push.part * 0.5;
  it.each(BREEDS)('%s: at low speed one hind paw reaches the ground beside the deck, the other three stay on it', (breed) => {
    expect(ridePhase(slow, mid)).toBe('push');
    const cat = ride(buildCat(breed), slow, mid);
    for (const [i, p] of paws(cat).entries()) {
      if (i !== RIDE_POSE.push.leg) { expect(Math.abs(p.low - DECK_TOP)).toBeLessThanOrEqual(0.02); continue; }
      expect(p.low).toBeCloseTo(0, 1);
      expect(Math.abs(p.low), breed).toBeLessThanOrEqual(0.02);
      expect(Math.abs(p.at.x), breed).toBeGreaterThan(0.18); // clear of the deck's edge
    }
  });
  it('now and then only, never at speed, at a standstill, in a carve or with the stick let go', () => {
    expect(ridePhase(slow, RIDE_POSE.push.every * 0.8)).toBe('stance');
    expect(ridePhase(board({ v: 5 }), mid)).toBe('stance');
    expect(ridePhase(board({ v: 0 }), mid)).toBe('stance');
    expect(ridePhase(board({ v: 1.5, lean: 0.6 }), mid)).toBe('lean');
    expect(ridePhase(slow, mid, { pushing: false })).toBe('stance');
  });
});

describe('the trick clock', () => {
  const trick = (trickT, name = 'ollie') => board({ mode: 'air', trick: name, trickT });
  it('crouch, pop, tuck, land', () => {
    expect([0.1, 0.3, 0.6, 0.9].map((k) => ridePhase(trick(k), 0))).toEqual(['crouch', 'pop', 'tuck', 'land']);
    expect(ridePhase(board({ trick: 'tailstop' }), 0)).toBe('crouch');
    const pose = (k) => {
      const cat = ride(buildCat('tabby'), trick(k));
      return { body: cat.userData.parts.body.position.y, pitch: cat.userData.parts.body.rotation.x, paws: paws(cat).map((p) => p.low - DECK_TOP) };
    };
    const [crouch, pop, tuck, land, stance] = [pose(0.12), pose(0.28), pose(0.6), pose(0.88), pose(0)];
    expect(crouch.body).toBeLessThan(stance.body - 0.04);
    expect(pop.pitch).toBeGreaterThan(0.2);
    expect(pop.paws[0]).toBeGreaterThan(pop.paws[2] + 0.05); // the front paws lift first
    for (const low of tuck.paws) expect(low).toBeGreaterThan(0.05);
    expect(land.body).toBeLessThan(stance.body - 0.03);
    for (const low of [...crouch.paws, ...land.paws, ...stance.paws]) expect(Math.abs(low)).toBeLessThanOrEqual(0.02);
  });
  it('moves smoothly along the clock', () => {
    const cat = buildCat('tabby');
    let last = null;
    for (let k = 0; k <= 1.0001; k += 0.02) {
      ride(cat, trick(Math.min(1, k)));
      const y = cat.userData.parts.body.position.y;
      if (last !== null) expect(Math.abs(y - last)).toBeLessThan(0.025);
      last = y;
    }
  });
});

describe('reduced motion', () => {
  it('holds the stance with no push and no tuck', () => {
    const o = { reducedMotion: true };
    const cases = [board({ v: 1.5 }), board({ mode: 'air', trick: 'ollie', trickT: 0.6 }), board({ lean: 1, v: 4 }), board({ mode: 'wobble', t: 0.05 })];
    const t = RIDE_POSE.push.every * 0.25;
    for (const b of cases) {
      expect(ridePhase(b, t, o)).toBe('stance');
      const cat = ride(buildCat('tabby'), b, t, o);
      for (const p of paws(cat)) expect(Math.abs(p.low - DECK_TOP)).toBeLessThanOrEqual(0.02);
      expect(cat.userData.parts.body.rotation.z).toBe(0);
    }
  });
});

describe('reduced motion and the tail', () => {
  it('holds still as she rides; without it, it waves by the clock', () => {
    const tail = (b, t, o) => ride(buildCat('tabby'), b, t, o).userData.parts.tailPivots.map((p) => [...p.rotation.toArray().slice(0, 3), ...p.position.toArray()]);
    for (const b of [board(), board({ v: 4, lean: 0.8 }), board({ mode: 'wobble', t: 0.05 })]) {
      expect(tail(b, 6.3, { reducedMotion: true })).toEqual(tail(b, 5, { reducedMotion: true }));
    }
    for (const t of [5, 6.3]) {
      tail(board(), t, { pushing: false }).forEach((p, i) => expect(p[1]).toBeCloseTo(RIDE_POSE.tailWave * Math.sin(t * 2.2 - i * 0.7), 9));
    }
  });
});

describe('reduced motion in a trick', () => {
  it('one held crouch: lower than the stance, the same all through, paws on the deck', () => {
    const o = { reducedMotion: true, hold: true };
    const at = (k) => ride(buildCat('tabby'), board({ mode: 'air', trick: 'spin', trickT: k }), 5, o);
    const stance = ride(buildCat('tabby'), board(), 5, { reducedMotion: true }).userData.parts.body.position.y;
    const [a, b] = [at(0.2), at(0.8)];
    expect(a.userData.parts.body.position.y).toBeLessThan(stance - 0.04);
    expect(b.userData.parts.body.position.y).toBeCloseTo(a.userData.parts.body.position.y, 6);
    for (const p of paws(b)) expect(Math.abs(p.low - DECK_TOP)).toBeLessThanOrEqual(0.02);
  });
});

describe('look only', () => {
  it('the cat group is not moved, the next plain pose is untouched, and Hagrid is left alone', () => {
    const a = buildCat('tabby');
    const b = buildCat('tabby');
    for (const c of [a, b]) c.userData.idleSeed = 7; // each built cat draws its own
    ride(a, board({ v: 1.5, lean: 0.1 }), 0.4);
    animateCat(b, 'follow', 0.4, 0); // the same history, without the board
    expect(a.rotation.z).toBe(0);
    const leg = a.userData.parts.legs[RIDE_POSE.push.leg];
    expect(pawLow(leg)).toBeLessThan(-0.05);
    a.userData.rideDo = undefined;
    for (const cat of [a, b]) { cat.position.set(0, 0, 0); animateCat(cat, 'follow', 9, 1.5); cat.updateMatrixWorld(true); }
    const parts = (cat) => [...cat.userData.parts.legs, cat.userData.parts.body, cat.userData.parts.tail].flatMap((p) => [...p.position.toArray(), p.rotation.x, p.rotation.z, p.scale.y]);
    parts(a).forEach((v, i) => expect(v, `value ${i}`).toBeCloseTo(parts(b)[i], 6));
    const hen = buildCat('hagrid');
    const before = JSON.stringify(hen.children.map((c) => c.position.toArray()));
    applyBoardPose(hen, board({ v: 1.5 }), 1);
    expect(JSON.stringify(hen.children.map((c) => c.position.toArray()))).toBe(before);
  });
});
