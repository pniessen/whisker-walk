import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { animateCat } from '../src/cat/animator.js';
import { buildCat } from '../src/cat/model.js';
import { TURN } from '../src/cat/turn.js';
import { catVolumes } from '../src/people/reach.js';

// Cat turning, round 1 (src/cat/turn.js): look only. The heading (the group's
// rotation.y) and position are never written; the drawn parts bend on top of
// the pose; a cat that never turns is posed exactly as before.

const DT = 1 / 60;
const stray = () => buildCat('tabby', undefined, { simple: true });

// Walk the cat through n frames turning at `rate` rad/s, at `speed`. Returns the cat.
// off: the turn layer kept from starting (its record dropped every frame): the same cat, as before this round.
function run(cat, { frames = 40, rate = 0, speed = 1.5, state = 'follow', t0 = 1, reducedMotion = false, off = false } = {}) {
  for (let i = 0; i < frames; i++) {
    cat.rotation.y += rate * DT;
    if (off) delete cat.userData.turn;
    animateCat(cat, state, t0 + i * DT, speed, reducedMotion);
  }
  return cat;
}

// Every drawn number the turn could touch.
function snapshot(cat) {
  const { body, head, tail, tailPivots, legs } = cat.userData.parts;
  const v = (o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()];
  return [v(body), v(head), v(tail), ...tailPivots.map(v), ...legs.map(v)].flat();
}

describe('cat turning (look only)', () => {
  it('a cat walking straight is posed exactly as without the turn layer', () => {
    const a = run(stray(), { rate: 0 });
    const b = run(stray(), { rate: 0, off: true });
    expect(snapshot(a)).toEqual(snapshot(b));
    expect(a.userData.turn.on).toBe(false);
  });

  it('never writes the heading or the root position', () => {
    const cat = stray();
    cat.position.set(1, 0, 2);
    for (let i = 0; i < 60; i++) {
      const yaw = 0.03 * i;
      cat.rotation.y = yaw;
      animateCat(cat, 'follow', 1 + i * DT, 2.5, false);
      expect(cat.rotation.y).toBe(yaw);
      expect(cat.position.toArray()).toEqual([1, 0, 2]);
    }
  });

  it('a left turn: the head leads into it, the tail swings out, the cat leans in', () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 50 });
    const { head, body, tailPivots } = cat.userData.parts;
    const plain = run(stray(), { rate: 2.5, speed: 3, frames: 50, off: true });
    const p = plain.userData.parts;
    expect(head.rotation.y - p.head.rotation.y).toBeGreaterThan(0.2); // into the turn (+: left)
    expect(body.rotation.z - p.body.rotation.z).toBeGreaterThan(0.05); // leaning in (left side down)
    expect(tailPivots[0].rotation.y - p.tailPivots[0].rotation.y).toBeGreaterThan(0.05); // out (+: right)
  });

  it('the head goes first, then the shoulders, then the hips', () => {
    const cat = run(stray(), { rate: 3, frames: 6 });
    const r = cat.userData.turn;
    expect(r.h).toBeGreaterThan(r.s);
    expect(r.s).toBeGreaterThan(r.p);
    expect(r.p).toBeGreaterThan(0);
  });

  it('a right turn mirrors a left one', () => {
    const L = run(stray(), { rate: 2, speed: 3 }).userData.turn;
    const R = run(stray(), { rate: -2, speed: 3 }).userData.turn;
    for (const k of ['h', 's', 'p', 'tail', 'lean']) expect(R[k]).toBeCloseTo(-L[k], 9);
  });

  it('reduced motion: no lean, a softer bend', () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 50, reducedMotion: true });
    expect(cat.userData.turn.lean).toBe(0);
    const full = run(stray(), { rate: 2.5, speed: 3, frames: 50 });
    const yaw = (c) => c.userData.parts.head.rotation.y;
    const plain = run(stray(), { rate: 2.5, speed: 3, frames: 50, reducedMotion: true, off: true });
    expect(Math.abs(yaw(cat) - yaw(plain))).toBeLessThan(Math.abs(yaw(full) - yaw(plain)));
  });

  it('a lean shortens only the inside legs, keeping their paws down', () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 50 });
    const plain = run(stray(), { rate: 2.5, speed: 3, frames: 50, off: true });
    const legs = cat.userData.parts.legs;
    const box = new THREE.Box3();
    cat.updateMatrixWorld(true);
    legs.forEach((leg, i) => {
      const was = plain.userData.parts.legs[i].scale.y;
      if (leg.position.x < 0) expect(leg.scale.y).toBeLessThan(was); // the left legs: inside a left turn
      else expect(leg.scale.y).toBe(was);
      box.setFromObject(leg.userData.paw);
      expect(box.min.y).toBeGreaterThan(-0.03);
    });
  });

  it("holds her head's spot on the ground where the pose put it (the bumps read it)", () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 30 });
    const plain = run(stray(), { rate: 2.5, speed: 3, frames: 30, off: true });
    const mid = (c) => { c.rotation.y = 0; c.updateMatrixWorld(true); return catVolumes(c).head.center; };
    const a = mid(cat).clone(), b = mid(plain);
    expect(Math.abs(cat.userData.parts.head.rotation.y - plain.userData.parts.head.rotation.y)).toBeGreaterThan(0.2);
    expect(Math.hypot(a.x - b.x, a.z - b.z)).toBeLessThan(1e-9);
  });

  it('turning on the spot steps the paws in turn instead of spinning on a pivot', () => {
    const cat = stray();
    const lifted = new Set();
    for (let i = 0; i < 90; i++) {
      cat.rotation.y += 2.5 * DT;
      animateCat(cat, 'follow', 1 + i * DT, 0, false);
      cat.userData.parts.legs.forEach((leg, j) => { if (Math.abs(leg.rotation.z) > 0.03) lifted.add(j); });
    }
    expect(cat.userData.turn.w).toBeGreaterThan(0.9);
    expect([...lifted].sort()).toEqual([0, 1, 2, 3]);
  });

  it('a snapped heading is paid out as a short turn, not one frame', () => {
    const cat = stray();
    animateCat(cat, 'follow', 1, 1, false);
    cat.rotation.y = Math.PI / 2;
    animateCat(cat, 'follow', 1 + DT, 1, false);
    const r = cat.userData.turn;
    expect(r.debt).toBeGreaterThan(1);
    run(cat, { frames: 20, t0: 1 + 2 * DT, speed: 1 });
    expect(r.debt).toBe(0);
  });

  it('settles back to the plain pose after the turn, with nothing left over', () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 40 });
    run(cat, { rate: 0, speed: 3, frames: 400, t0: 1 + 40 * DT });
    const plain = run(stray(), { rate: 2.5, speed: 3, frames: 40, off: true });
    run(plain, { rate: 0, speed: 3, frames: 400, t0: 1 + 40 * DT, off: true });
    expect(cat.userData.turn.on).toBe(false);
    expect(snapshot(cat)).toEqual(snapshot(plain));
  });

  it('is deterministic: two identical cats turned alike pose alike', () => {
    expect(snapshot(run(stray(), { rate: 1.7, speed: 2.2 }))).toEqual(snapshot(run(stray(), { rate: 1.7, speed: 2.2 })));
  });

  it('a clock jump does not read as a turn', () => {
    const cat = stray();
    animateCat(cat, 'follow', 1, 1, false);
    cat.rotation.y = 2;
    animateCat(cat, 'follow', 50, 1, false);
    expect(cat.userData.turn.on).toBe(false);
  });

  it('other states are left as they were, and the tail root put back', () => {
    const cat = run(stray(), { rate: 2.5, speed: 3, frames: 30 });
    expect(cat.userData.parts.tail.position.x).not.toBe(0);
    animateCat(cat, 'groom', 1 + 30 * DT, 0, false);
    expect(cat.userData.parts.tail.position.x).toBe(0);
    expect(cat.userData.turn.on).toBe(false);
  });

  it('keeps every bend within its cap', () => {
    const cat = run(stray(), { rate: 20, speed: 6, frames: 120 });
    const r = cat.userData.turn;
    expect(Math.abs(r.lean)).toBeLessThanOrEqual(TURN.leanMax + 1e-12);
    expect(Math.abs(r.h)).toBeLessThanOrEqual(TURN.RATE + 1e-9);
  });
});
