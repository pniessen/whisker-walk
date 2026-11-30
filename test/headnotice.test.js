import { describe, it, expect } from 'vitest';
import { buildCat } from '../src/cat/model.js';
import { animateCat } from '../src/cat/animator.js';
import { aimNotice, aimHead, NOTICE_MAX_SPEED } from '../src/cat/headaim.js';

const DT = 1 / 60;
function cat() { const c = buildCat('tabby'); c.position.set(0, 0, 0); c.rotation.y = 0; return c; }
function run(c, target, secs = 0.6, speed = 0, opts) {
  let w = 0;
  for (let i = 0; i < secs / DT; i++) { animateCat(c, 'idle', i * DT, speed, false, 0); w = aimNotice(c, target, DT, speed, opts); }
  return w;
}
const head = (c) => c.userData.parts.head.rotation;

describe('the cat notices: head', () => {
  it('uses the walk speed (3.5 x 0.85), not the run', () => { expect(NOTICE_MAX_SPEED).toBeCloseTo(2.975, 5); });
  it('writes nothing with no target', () => {
    const c = cat(); animateCat(c, 'idle', 0, 0, false, 0); const before = head(c).toArray().slice(0, 3);
    expect(aimNotice(c, null, DT, 0)).toBe(0);
    expect(head(c).toArray().slice(0, 3)).toEqual(before);
  });
  it('turns left and right toward a target, within the limit', () => {
    const l = cat(); expect(run(l, { x: -5, y: 0.3, z: 0.2 })).toBe(1);
    const r = cat(); run(r, { x: 5, y: 0.3, z: 0.2 });
    // forward is -z; a target on -x is to her left (+yaw)
    expect(head(l).y).toBeGreaterThan(0.5); expect(head(r).y).toBeLessThan(-0.5);
    expect(Math.abs(head(l).y)).toBeLessThanOrEqual(1.0 + 1e-6);
  });
  it('looks down at something low and near', () => {
    const d = cat(), u = cat(); const base = cat(); animateCat(base, 'idle', 0.6 - DT, 0, false, 0);
    run(d, { x: 0, y: -2, z: -1 }); run(u, { x: 0, y: 3, z: -1 });
    expect(head(d).x).toBeLessThan(head(u).x); // up is +x (as aimHead)
    expect(head(d).x - head(base).x).toBeLessThan(-0.3); // down, held to -0.35
  });
  it('eases off to weight 0 at run speed', () => {
    const c = cat(); run(c, { x: -5, y: 0, z: 0 });
    expect(run(c, { x: -5, y: 0, z: 0 }, 0.6, 4)).toBe(0);
  });
  it('perk is quick (0.15 s), look is softer', () => {
    const p = cat(), l = cat();
    expect(run(p, { x: -5, y: 0, z: 0 }, 0.16, 0, { kind: 'perk' })).toBe(1);
    expect(run(l, { x: -5, y: 0, z: 0 }, 0.16, 0, { kind: 'look' })).toBeLessThan(1);
  });
  it('gives aimHead priority', () => {
    const c = cat(); animateCat(c, 'follow', 0, 0, false, 0);
    for (let i = 0; i < 30; i++) { animateCat(c, 'follow', i * DT, 0, false, 0); aimHead(c, { x: -3, y: 1, z: -1 }, DT, 'follow', 0); }
    animateCat(c, 'follow', 1, 0, false, 0); aimHead(c, { x: -3, y: 1, z: -1 }, DT, 'follow', 0);
    const withHead = head(c).toArray().slice(0, 3);
    aimNotice(c, { x: 3, y: 0, z: 0 }, DT, 0);
    expect(head(c).toArray().slice(0, 3)).toEqual(withHead);
  });
});
