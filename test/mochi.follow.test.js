// Mochi's follower (src/placestory/mochi/follow.js): she walks the cat's own track, keeps her distance, never gets in the way,
// and is put back out of view when she cannot keep up (design 4.2 rule 3).
import { describe, it, expect } from 'vitest';
import * as F from '../src/placestory/mochi/follow.js';

const DT = 1 / 30;
const none = new Set();
const hop = new Set(['hop']);

// the cat walks the line z = 0 at `speed` for `secs`; Mochi follows. Returns what each frame saw.
function walkLine({ speed = 3, secs = 12, can = none, tag = 'walk', inView = undefined } = {}) {
  const track = F.createTrack();
  const cat = { x: 0, y: 0, z: 0 };
  F.record(track, cat, 'walk');
  const f = F.createFollower(track, { x: -2, y: 0, z: 0 }, cat);
  const seen = [];
  for (let i = 0; i < secs / DT; i++) {
    cat.x += speed * DT;
    F.record(track, cat, tag);
    const r = F.step(f, track, DT, cat, tag, { can, inView });
    seen.push({ d: Math.hypot(cat.x - f.x, cat.z - f.z), r, x: f.x, catX: cat.x });
  }
  return { track, cat, f, seen };
}

describe('the follower walks the cat’s own track', () => {
  it('keeps about the same distance behind a cat who walks, and never gets ahead of her', () => {
    const { seen } = walkLine({ speed: 2.5, secs: 20 });
    for (const s of seen.slice(60)) { // (after a couple of seconds)
      expect(s.d).toBeGreaterThan(1.2);
      expect(s.d).toBeLessThan(3.2);
      expect(s.x).toBeLessThan(s.catX);
    }
  });
  it('keeps up with a cat who runs, and stops when she stops', () => {
    const { seen, f, cat } = walkLine({ speed: 6, secs: 15 });
    expect(Math.max(...seen.slice(90).map((s) => s.d))).toBeLessThan(6);
    expect(F.gapOf(F.createTrack(), f, cat)).toBeGreaterThan(0);
    const track = F.createTrack();
    const still = { x: 0, y: 0, z: 0 };
    F.record(track, still, 'walk');
    const g = F.createFollower(track, { x: -5, y: 0, z: 0 }, still);
    for (let i = 0; i < 300; i++) F.step(g, track, DT, still, 'walk', { can: none });
    expect(Math.hypot(g.x, g.z)).toBeGreaterThan(F.GAP_M - 0.3); // (she does not come up to the cat: nothing to bump)
    expect(Math.hypot(g.x, g.z)).toBeLessThan(F.GAP_M + 1);
    expect(g.moving).toBe(false);
  });
  it('never touches the cat she follows', () => {
    const track = F.createTrack();
    const cat = Object.freeze({ x: 3, y: 0, z: 0 });
    F.record(track, cat, 'walk');
    const f = F.createFollower(track, { x: 0, y: 0, z: 0 }, cat);
    expect(() => { for (let i = 0; i < 100; i++) F.step(f, track, DT, cat, 'walk', { can: none }); }).not.toThrow();
  });
  it('keeps only the last thirty metres of the track', () => {
    const { track } = walkLine({ speed: 4, secs: 30 });
    expect(track.len).toBeLessThanOrEqual(F.KEEP_M + F.CRUMB_M);
    expect(track.crumbs.length).toBeLessThan(120);
  });
});

describe('catching up, out of view', () => {
  it('a cat who is suddenly far away (a ride, a fall, a swap of place) puts her back within six metres, out of view', () => {
    const track = F.createTrack();
    const cat = { x: 0, y: 0, z: 0 };
    F.record(track, cat, 'walk');
    const f = F.createFollower(track, { x: -2, y: 0, z: 0 }, cat);
    for (let x = 0; x <= 70; x += 0.3) { cat.x = x; F.record(track, cat, 'walk'); }
    const inView = (x) => Math.abs(x - cat.x) < 2.5; // (the picture holds what is near the cat)
    const r = F.step(f, track, DT, cat, 'walk', { can: none, inView });
    expect(r.relocated).toBe(true);
    expect(cat.x - f.x).toBeGreaterThanOrEqual(2.9);
    expect(cat.x - f.x).toBeLessThanOrEqual(6.1);
    expect(inView(f.x)).toBe(false);
  });
  it('out of view for eight seconds is long enough; in view she is never moved about', () => {
    const track = F.createTrack();
    const cat = { x: 0, y: 0, z: 0 };
    F.record(track, cat, 'walk');
    const f = F.createFollower(track, { x: -2, y: 0, z: 0 }, cat);
    for (let x = 0; x <= 20; x += 0.3) { cat.x = x; F.record(track, cat, 'walk'); }
    f.x = 8; // twelve metres back, round a corner
    let moved = 0;
    const out = (x) => Math.abs(x - cat.x) < 2.5;
    for (let i = 0; i < 6 * 30; i++) moved += F.step(f, track, DT, cat, 'walk', { can: none, hold: true, inView: out }).relocated ? 1 : 0; // (held where she is: a beat of hers)
    expect(moved).toBe(0);
    for (let i = 0; i < 3 * 30; i++) moved += F.step(f, track, DT, cat, 'walk', { can: none, hold: true, inView: out }).relocated ? 1 : 0;
    expect(moved).toBe(1);
    expect(cat.x - f.x).toBeLessThanOrEqual(6.1);
    // and in view, even a long way off (30 m, over the 25) she is left to run to catch up, not moved
    const g = F.createFollower(track, { x: -10, y: 0, z: 0 }, cat);
    g.x = -10;
    expect(F.step(g, track, DT, cat, 'walk', { can: none, inView: () => true }).relocated).toBe(false);
  });
  it('is not lost when nothing says what the camera sees (a tool, a test)', () => {
    const { seen } = walkLine({ speed: 3, secs: 6 });
    expect(seen.every((s) => !s.r.relocated)).toBe(true);
  });
});

describe('what she cannot do yet is where she stops', () => {
  // the cat walks to x = 10, hops onto something at x = 11 (a hop crumb), stays a while, then hops down at x = 12 and walks on
  function hopScene({ can, upS = 4 }) {
    const track = F.createTrack();
    const cat = { x: 0, y: 0, z: 0 };
    F.record(track, cat, 'walk');
    const f = F.createFollower(track, { x: -2, y: 0, z: 0 }, cat);
    const run = (secs, tag, fn) => { for (let i = 0; i < secs / DT; i++) { fn?.(); F.record(track, cat, tag); F.step(f, track, DT, cat, tag, { can }); } };
    run(3.4, 'walk', () => { cat.x += 3 * DT; });
    cat.x = 11; cat.y = 0.58; run(upS, 'hop');
    return { track, cat, f, run };
  }
  it('stops at the foot of a hop she has not learned, and waits there', () => {
    const { f, cat } = hopScene({ can: none });
    expect(f.blocked).toBe('hop');
    expect(f.x).toBeLessThan(11);
    expect(f.y).toBe(0);
    expect(Math.hypot(cat.x - f.x, cat.z - f.z)).toBeLessThan(3.6);
  });
  it('follows the hop, up and down, once she has learned it', () => {
    const { f, run, cat } = hopScene({ can: hop });
    expect(f.blocked).toBeNull();
    expect(f.y).toBeGreaterThan(0.4); // (she is up beside the cat)
    cat.x = 12; cat.y = 0;
    run(2, 'walk');
    expect(f.y).toBeLessThan(0.2);
  });
  it('goes round it when the cat has come down and walked on: she is never stuck', () => {
    const { f, run, cat } = hopScene({ can: none });
    cat.x = 11.8; cat.y = 0;
    run(0.5, 'walk');
    const wait = f.blockedS;
    run(14, 'walk', () => { cat.x += 2 * DT; });
    expect(f.blocked).toBeNull();
    expect(wait).toBeGreaterThanOrEqual(0);
    expect(cat.x - f.x).toBeLessThan(6);
  });
  it('is put back by the catch-up when the way round is long, out of view', () => {
    const track = F.createTrack();
    const cat = { x: 0, y: 0, z: 0 };
    F.record(track, cat, 'walk');
    const f = F.createFollower(track, { x: -2, y: 0, z: 0 }, cat);
    for (let x = 1; x <= 8; x += 0.3) { cat.x = x; F.record(track, cat, 'walk'); F.step(f, track, 0.05, cat, 'walk', { can: none }); }
    for (let x = 8; x <= 30; x += 0.3) { cat.x = x; cat.y = 3; F.record(track, cat, 'hop'); F.step(f, track, 0.05, cat, 'hop', { can: none }); } // a long run over the roofs
    cat.y = 0;
    let relocated = false;
    for (let x = 30; x <= 80; x += 0.3) { cat.x = x; F.record(track, cat, 'walk'); relocated = F.step(f, track, 0.05, cat, 'walk', { can: none, inView: (px) => Math.abs(px - cat.x) < 2.5 }).relocated || relocated; }
    expect(relocated).toBe(true);
    expect(cat.x - f.x).toBeLessThanOrEqual(6.1);
  });
});
