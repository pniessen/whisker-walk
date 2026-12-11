import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { readFileSync } from 'node:fs';
import {
  createCritters, PREY_NOTICE, PREY_NOTICE_STALKED, HIDE_REACH, PREY_STARTLE, STILL_SPEED, CAT_SPEED_CAP,
  GOAT_NOTICE, GOAT_DAY_SHARE, goatToday, goatForDay, villagerPos,
} from '../src/critters.js';
import { createPeopleKit, personFor, spotKind } from '../src/people/index.js';
import { critterLabel } from '../src/game/labels.js';
import { mulberry32 } from '../src/rng.js';
import { useDuckMaker } from '../src/critters.js';
import { gorgeGround, SHOULDER, CLIFFTOP } from '../src/world/gorgeshape.js';
import { FLAT_GROUND } from '../src/ground.js';
import { propsFor } from '../src/propsets.js';
import { readSource } from './helpers/readsrc.js';

// A scene stand-in — createCritters only ever add()s and remove()s groups, so
// nothing here needs a real THREE.Scene (same approach as secrets.test.js).
const scene = { add() {}, remove() {} };

const positionsOf = (critters, type) =>
  critters.list.filter((c) => c.type === type).map((c) => [c.group.position.x, c.group.position.z]);

// v18 Task 1.4e. The eight dusk fireflies were placed with a bare
// Math.random() inside a builder that otherwise threads the injected seeded
// RNG, which meant two co-walkers on the same room seed saw the fireflies in
// different places. Determinism under a shared seed is a hard rule for
// anything placed in the world, cosmetic or not.
describe('createCritters firefly determinism', () => {
  it('places the eight dusk fireflies from the injected rng', () => {
    const a = createCritters(scene, [], { spawnFireflies: true, rng: mulberry32(1234) });
    const b = createCritters(scene, [], { spawnFireflies: true, rng: mulberry32(1234) });
    expect(positionsOf(a, 'firefly')).toHaveLength(8);
    expect(positionsOf(a, 'firefly')).toEqual(positionsOf(b, 'firefly'));
  });

  it('places them differently under a different seed', () => {
    // Guards against the opposite failure: an rng that is threaded but
    // ignored would also make the two runs above match.
    const a = createCritters(scene, [], { spawnFireflies: true, rng: mulberry32(1) });
    const b = createCritters(scene, [], { spawnFireflies: true, rng: mulberry32(2) });
    expect(positionsOf(a, 'firefly')).not.toEqual(positionsOf(b, 'firefly'));
  });

  it('draws every coordinate from the injected rng, never Math.random', () => {
    // Sixteen draws — an x and a z per firefly. If any coordinate still came
    // from Math.random the count would fall short.
    let draws = 0;
    const rng = () => { draws++; return 0.5; };
    const c = createCritters(scene, [], { spawnFireflies: true, rng });
    expect(draws).toBe(16);
    // rng() === 0.5 puts every firefly dead centre: (0.5 - 0.5) * 60 === 0.
    expect(positionsOf(c, 'firefly')).toEqual(Array.from({ length: 8 }, () => [0, 0]));
  });

  it('spawns no fireflies and draws nothing when the walk is not dusk', () => {
    let draws = 0;
    const rng = () => { draws++; return 0.5; };
    const c = createCritters(scene, [{ type: 'bird', x: 3, z: 4 }], { rng });
    expect(positionsOf(c, 'firefly')).toEqual([]);
    expect(draws).toBe(0);
    expect(positionsOf(c, 'bird')).toEqual([[3, 4]]);
  });

  it('falls back to Math.random when no rng is injected', () => {
    // Solo walks pass walkRng === Math.random, and an older caller passes no
    // rng at all; neither may throw or lose its fireflies.
    const c = createCritters(scene, [], { spawnFireflies: true });
    expect(positionsOf(c, 'firefly')).toHaveLength(8);
    for (const [x, z] of positionsOf(c, 'firefly')) {
      expect(Math.abs(x)).toBeLessThanOrEqual(30);
      expect(Math.abs(z)).toBeLessThanOrEqual(30);
    }
  });

  it('ignores a non-function rng rather than throwing', () => {
    for (const rng of [null, 'random', 42, {}, []]) {
      expect(() => createCritters(scene, [], { spawnFireflies: true, rng })).not.toThrow();
    }
  });
});

// ---------------------------------------------------------------------------
// v18 CF-5 — Far Call's critter half.
//
// The spec says a Far Call meow draws "strays and critters"; only the stray
// half shipped, because critters.js was outside the implementing task's
// ownership. The draw moves each called critter's IDLE ANCHOR — the centre
// point every idle pattern is built around — rather than the critter itself,
// so its patrol/circle/hover glides over instead of teleporting.
// ---------------------------------------------------------------------------

// The real game passes a THREE.Vector3 here (session.cat.position), and the
// draw clones and normalizes it, so the test uses the real class.
const V = (x, z) => new THREE.Vector3(x, 0, z);

describe('createCritters — Far Call (v18 CF-5)', () => {
  // A squirrel out in the far band and a bird beside it, so one call
  // exercises both the draw and the untouched startle.
  const spawns = () => [
    { type: 'squirrel', x: 15, z: 0 },
    { type: 'bird', x: 3, z: 0 },
    { type: 'villager', x: 4, z: 0 },
    { type: 'duck', x: 40, z: 0 }, // beyond the 22m band
  ];
  const byType = (c, type) => c.list.find((x) => x.type === type);
  const step = (c, seconds) => {
    // 60Hz, the rate the render loop actually drives update at.
    for (let i = 0; i < seconds * 60; i++) c.update(1 / 60, i / 60, V(0, 0), V(0, 0));
  };

  it('leaves every critter exactly where it was without the skill', () => {
    // The no-skill path — and the remote-meow path, which never passes far —
    // must be the pre-v18 loop.
    const c = createCritters(scene, spawns(), {});
    const sq = byType(c, 'squirrel');
    const home = sq.anchor.clone();
    expect(c.reactToMeow(V(0, 0))).toBe(0);
    expect(sq.anchorTo).toBe(null);
    step(c, 1);
    expect(sq.anchor.equals(home)).toBe(true);
  });

  it('draws a curious critter in the far band toward the caller', () => {
    const c = createCritters(scene, spawns(), {});
    const sq = byType(c, 'squirrel');
    expect(c.reactToMeow(V(0, 0), { far: true })).toBe(1); // squirrel only
    expect(sq.anchorTo).not.toBe(null);
    const before = sq.anchor.length();
    step(c, 2);
    expect(sq.anchor.length()).toBeLessThan(before);
  });

  it('stops a body length short instead of stacking on the caller', () => {
    const c = createCritters(scene, spawns(), {});
    const sq = byType(c, 'squirrel');
    c.reactToMeow(V(0, 0), { far: true });
    step(c, 20); // longer than the call, so it also arrives and heads home
    expect(sq.anchorTo).toBe(null); // the call lapsed
    step(c, 20);
    // Home again: a called critter must not abandon its spawn patrol.
    expect(sq.anchor.distanceTo(sq.anchorHome)).toBeLessThan(0.01);
  });

  it('parks the anchor at the standoff distance while the call is live', () => {
    const c = createCritters(scene, spawns(), {});
    const sq = byType(c, 'squirrel');
    c.reactToMeow(V(0, 0), { far: true });
    // 2.2m out along the squirrel's own bearing from the caller (+x here).
    expect(sq.anchorTo.x).toBeCloseTo(2.2, 5);
    expect(sq.anchorTo.z).toBeCloseTo(0, 5);
  });

  it('ignores critters beyond the 22m band', () => {
    const c = createCritters(scene, spawns(), {});
    expect(byType(c, 'duck').anchorTo).toBe(null);
    c.reactToMeow(V(0, 0), { far: true });
    expect(byType(c, 'duck').anchorTo).toBe(null);
  });

  it('never draws the critters a meow scatters, and still scatters them', () => {
    // Birds and seagulls bolt at a meow. Drawing them would have the same
    // meow do two opposite things in one frame.
    const c = createCritters(scene, spawns(), {});
    const bird = byType(c, 'bird');
    c.reactToMeow(V(0, 0), { far: true });
    expect(bird.fleeing).toBe(true);  // unchanged startle
    expect(bird.anchorTo).toBe(null); // and no draw
  });

  it('a rabbit never answers a Far Call: it only bolts', () => {
    const c = createCritters(scene, [{ type: 'rabbit', x: 15, z: 0 }], {});
    const rabbit = byType(c, 'rabbit');
    expect(c.reactToMeow(V(0, 0), { far: true })).toBe(0);
    expect(rabbit.anchorTo).toBe(null);
    step(c, 2);
    expect(rabbit.anchor.x).toBeCloseTo(15, 5);
    expect(rabbit.anchor.z).toBeCloseTo(0, 5);
  });

  it('a frog never answers a Far Call: it only bolts', () => {
    const c = createCritters(scene, [{ type: 'frog', x: 15, z: 0 }], {});
    const frog = byType(c, 'frog');
    expect(c.reactToMeow(V(0, 0), { far: true })).toBe(0);
    expect(frog.anchorTo).toBe(null);
    step(c, 2);
    expect(frog.anchor.x).toBeCloseTo(15, 5);
    expect(frog.anchor.z).toBeCloseTo(0, 5);
  });

  it('still waves the villager and never draws it', () => {
    const c = createCritters(scene, spawns(), {});
    const v = byType(c, 'villager');
    c.reactToMeow(V(0, 0), { far: true });
    expect(v.meowWaveT).toBe(1.5);
    expect(v.anchorTo).toBe(null);
  });

  it('awards, marks and catches nothing — the draw is movement only', () => {
    // critters.nearest feeds the chase prompt and catchAt/pounceCatch pay
    // out, so a meow that marked a critter would out-farm walking over to it.
    const c = createCritters(scene, spawns(), {});
    const sq = byType(c, 'squirrel');
    const snapshot = { spottable: sq.spottable, fleeing: sq.fleeing, caughtUntil: sq.caughtUntil, stalkClose: sq.stalkClose };
    c.reactToMeow(V(0, 0), { far: true });
    expect({ spottable: sq.spottable, fleeing: sq.fleeing, caughtUntil: sq.caughtUntil, stalkClose: sq.stalkClose })
      .toEqual(snapshot);
  });

  it('draws nothing from Math.random — the call is derived from positions', () => {
    // critters.js takes an injected rng precisely so two co-walkers on one
    // room seed agree; a bare roll in the draw would reintroduce that split.
    const real = Math.random;
    let rolls = 0;
    Math.random = () => { rolls++; return real(); };
    try {
      const c = createCritters(scene, spawns(), {});
      rolls = 0; // spawn's own phase roll predates v18 and is not under test
      c.reactToMeow(V(0, 0), { far: true });
      step(c, 3);
      expect(rolls).toBe(0);
    } finally {
      Math.random = real;
    }
  });

  it('gives two co-walkers on one seed the same called-critter positions', () => {
    const make = () => createCritters(scene, spawns(), { rng: mulberry32(7) });
    const [a, b] = [make(), make()];
    for (const c of [a, b]) {
      c.reactToMeow(V(0, 0), { far: true });
      step(c, 3);
    }
    const anchors = (c) => c.list.map((x) => [x.anchor.x.toFixed(6), x.anchor.z.toFixed(6)]);
    expect(anchors(a)).toEqual(anchors(b));
  });
});

// ---------------------------------------------------------------------------
// v21 3b Task 13 — prey that evades.
//
// A mouse, rat or squirrel that notices the cat runs for the nearest cover
// within 15m and hides there for the rest of the walk. A trotting cat is
// noticed at PREY_NOTICE (3.5m), a stalking one only at PREY_NOTICE_STALKED
// (1.2m). A pounce-tag still pays exactly as before (the caller's job) and the
// tagged critter then hides too — caught and released, never removed.
// ---------------------------------------------------------------------------

describe('createCritters — prey that evades (v21 3b Task 13)', () => {
  // A critter that stands still (zero patrol span), by default a mouse at the
  // origin, with its cover 5m to the east.
  const still = (type = 'mouse', x = 0, z = 0) => ({ type, x, z, x2: x, z2: z });
  const HIDE = { x: 5, z: 0 };
  let clockT = 0;
  // One 60Hz frame in the order the game runs them: critters.update (main.js)
  // and then markStalked (game/avatar.js), so update reads LAST frame's flag.
  const frame = (c, cat, stalking = false) => {
    clockT += 1 / 60;
    c.update(1 / 60, clockT, cat, cat);
    c.markStalked(cat, stalking);
  };
  const run = (c, seconds, cat, stalking = false) => {
    for (let i = 0; i < Math.round(seconds * 60); i++) frame(c, cat, stalking);
  };
  const byType = (c, type) => c.list.find((x) => x.type === type);

  it('a mouse bolts for its hide when the cat trots up, and stays hidden', () => {
    const hidden = [];
    const c = createCritters(scene, [still()], { hides: [HIDE], onHide: (x) => hidden.push(x) });
    const mouse = byType(c, 'mouse');
    run(c, 1, V(-10, 0));
    expect(mouse.fleeing).toBe(false);
    expect(mouse.group.visible).toBe(true);

    let x = -10;
    while (!mouse.fleeing && x < -1) { x += 0.06; frame(c, V(x, 0)); } // trotting in, 3.6 m/s
    expect(mouse.fleeing).toBe(true);
    expect(x).toBeGreaterThan(-PREY_NOTICE); // noticed at the trotting distance
    expect(x).toBeLessThan(-PREY_NOTICE + 0.1);
    run(c, 0.3, V(x, 0));
    // It runs TOWARD its cover (east), at its dash speed (6.5m/s).
    expect(mouse.group.position.x).toBeGreaterThan(1.5);
    expect(mouse.group.position.x).toBeLessThan(2.5);
    expect(mouse.hidden).toBeFalsy();

    run(c, 1, V(-3, 0));
    expect(mouse.hidden).toBe(true);
    expect(mouse.group.visible).toBe(false); // contactshadows collapses a hidden mover's decal
    expect(mouse.spottable).toBe(false);
    expect(mouse.group.position.distanceTo(V(5, 0))).toBeLessThanOrEqual(HIDE_REACH);
    expect(hidden).toEqual([mouse]);

    // The cat walks away and a long time passes: it stays hidden, and the
    // walk was told exactly once.
    run(c, 40, V(-30, 0));
    expect(mouse.hidden).toBe(true);
    expect(mouse.group.visible).toBe(false);
    expect(hidden).toHaveLength(1);
    expect(c.list).toContain(mouse); // hidden, never removed
  });

  it('a rabbit bolts for its hide when the cat trots up, and stays hidden', () => {
    const hidden = [];
    const c = createCritters(scene, [still('rabbit')], { hides: [HIDE], onHide: (x) => hidden.push(x) });
    const rabbit = byType(c, 'rabbit');
    run(c, 1, V(-10, 0));
    expect(rabbit.fleeing).toBe(false);
    expect(rabbit.group.visible).toBe(true);

    let x = -10;
    while (!rabbit.fleeing && x < -1) { x += 0.06; frame(c, V(x, 0)); } // trotting in, 3.6 m/s
    expect(rabbit.fleeing).toBe(true);
    expect(x).toBeGreaterThan(-PREY_NOTICE); // noticed at the trotting distance
    expect(x).toBeLessThan(-PREY_NOTICE + 0.1);
    run(c, 0.3, V(x, 0));
    // It runs TOWARD its cover (east), at its dash speed (6.0m/s).
    expect(rabbit.group.position.x).toBeGreaterThan(1.3);
    expect(rabbit.group.position.x).toBeLessThan(2.3);
    expect(rabbit.hidden).toBeFalsy();

    run(c, 1, V(-3, 0));
    expect(rabbit.hidden).toBe(true);
    expect(rabbit.group.visible).toBe(false); // contactshadows collapses a hidden mover's decal
    expect(rabbit.spottable).toBe(false);
    expect(rabbit.group.position.distanceTo(V(5, 0))).toBeLessThanOrEqual(HIDE_REACH);
    expect(hidden).toEqual([rabbit]);

    // The cat walks away and a long time passes: it stays hidden, and the
    // walk was told exactly once.
    run(c, 40, V(-30, 0));
    expect(rabbit.hidden).toBe(true);
    expect(rabbit.group.visible).toBe(false);
    expect(hidden).toHaveLength(1);
    expect(c.list).toContain(rabbit); // hidden, never removed
  });

  it('a frog bolts for its hide when the cat trots up, and stays hidden', () => {
    const hidden = [];
    const c = createCritters(scene, [still('frog')], { hides: [HIDE], onHide: (x) => hidden.push(x) });
    const frog = byType(c, 'frog');
    run(c, 1, V(-10, 0));
    expect(frog.fleeing).toBe(false);
    expect(frog.group.visible).toBe(true);

    let x = -10;
    while (!frog.fleeing && x < -1) { x += 0.06; frame(c, V(x, 0)); }
    expect(frog.fleeing).toBe(true);
    run(c, 0.3, V(x, 0));
    // It runs TOWARD its cover (east), at its dash speed (5.0 m/s): 1.5 m in 0.3 s.
    expect(frog.group.position.x).toBeGreaterThan(1.0);
    expect(frog.group.position.x).toBeLessThan(2.0);
    expect(frog.hidden).toBeFalsy();

    run(c, 1.5, V(-3, 0));
    expect(frog.hidden).toBe(true);
    expect(frog.group.visible).toBe(false);
    expect(frog.spottable).toBe(false);
    expect(frog.group.position.distanceTo(V(5, 0))).toBeLessThanOrEqual(HIDE_REACH);
    expect(hidden).toEqual([frog]);

    run(c, 40, V(-30, 0));
    expect(frog.hidden).toBe(true);
    expect(hidden).toHaveLength(1);
    expect(c.list).toContain(frog);
  });

  it('a fleeing frog hops, and lands', () => {
    const c = createCritters(scene, [still('frog')], { hides: [HIDE] });
    const frog = byType(c, 'frog');
    run(c, 1, V(-10, 0));
    expect(frog.group.position.y).toBe(0);
    let x = -10;
    while (!frog.fleeing && x < -1) { x += 0.06; frame(c, V(x, 0)); }
    expect(frog.fleeing).toBe(true);
    let peak = 0;
    for (let i = 0; i < 90 && !frog.hidden; i++) {
      frame(c, V(x, 0));
      peak = Math.max(peak, frog.group.position.y);
    }
    expect(peak).toBeGreaterThan(0.05);
    expect(peak).toBeLessThanOrEqual(0.12 + 1e-9);
    expect(frog.hidden).toBe(true);
    expect(frog.group.position.y).toBe(0);
  });

  it('runs to the nearest hide, and only to one within 15m', () => {
    const c = createCritters(scene, [still('rat'), still('squirrel', 40, 0)], {
      hides: [{ x: 0, z: 9 }, { x: 0, z: -4 }, { x: 56, z: 0 }],
    });
    const rat = byType(c, 'rat');
    const squirrel = byType(c, 'squirrel');
    frame(c, V(-2, 0));
    run(c, 2, V(-2, 0));
    expect(rat.hidden).toBe(true);
    expect(rat.group.position.distanceTo(V(0, -4))).toBeLessThanOrEqual(HIDE_REACH);
    // The squirrel's only hide is 16m off: it dashes away instead and comes back.
    let x = 34; // (one 36m jump from the rat's spot reads as a snap, not a trot)
    while (!squirrel.fleeing && x < 39) { x += 0.06; frame(c, V(x, 0)); }
    expect(squirrel.fleeing).toBe(true);
    run(c, 1, V(x, 0));
    expect(squirrel.group.position.x).toBeGreaterThan(42); // away from the cat
    run(c, 3, V(-30, 0));
    expect(squirrel.fleeing).toBe(false);
    expect(squirrel.hidden).toBeFalsy();
    expect(squirrel.group.position.x).toBeCloseTo(40, 5);
  });

  it('a stalking cat gets much closer before the mouse notices', () => {
    expect(PREY_NOTICE).toBe(3.5);
    expect(PREY_NOTICE_STALKED).toBe(1.2);
    const c = createCritters(scene, [still()], { hides: [HIDE] });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-6, 0), true); // the cat was already stalking on its way in
    run(c, 1, V(-2, 0), true);
    expect(mouse.fleeing).toBe(false); // 2m away, stalking: unnoticed
    run(c, 1, V(-1.3, 0), true);
    expect(mouse.fleeing).toBe(false);
    frame(c, V(-1.1, 0), true);
    expect(mouse.fleeing).toBe(true);

    // The same 2m, trotting: noticed at once.
    const t = createCritters(scene, [still()], { hides: [HIDE] });
    frame(t, V(-2, 0), false);
    expect(byType(t, 'mouse').fleeing).toBe(true);
  });

  it('a hidden critter cannot be pounced, spotted, meowed at or called', () => {
    const c = createCritters(scene, [still('squirrel'), { type: 'villager', x: 9, z: 0 }], { hides: [HIDE] });
    const sq = byType(c, 'squirrel');
    const villager = byType(c, 'villager');
    frame(c, V(-3, 0));
    run(c, 3, V(-3, 0));
    expect(sq.hidden).toBe(true);
    const at = sq.group.position.clone();

    expect(c.nearest(at, 10)).toBe(null);             // no chase prompt
    expect(sq.spottable).toBe(false);                 // no spot award, no photo
    expect(c.pounceCatch(at)).toBe(null);             // no pounce-tag
    c.markStalked(at, true);
    expect(sq.stalkClose).toBeFalsy();                // no "perfect sneak"
    expect(c.catchAt(at)).toBe(null);
    expect(c.reactToMeow(at, { far: true })).toBe(0); // Far Call skips it
    expect(sq.anchorTo).toBe(null);
    // dismayNear still reaches the neighbour standing 4m from the hide: the
    // hidden-critter guard skips only the hidden one.
    villager.meowWaveT = 0;
    c.dismayNear(at, 8);
    expect(villager.meowWaveT).toBe(1.5);
    run(c, 30, at);                                   // standing right on its hide
    expect(sq.hidden).toBe(true);
    expect(sq.group.visible).toBe(false);
    expect(sq.group.position.equals(at)).toBe(true);
    expect(c.pounceCatch(at)).toBe(null);             // and still not, 30s later
  });

  it('a caught mouse pays once and then hides too', () => {
    const hidden = [];
    const c = createCritters(scene, [still()], { hides: [HIDE], onHide: (x) => hidden.push(x) });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-0.5, 0), true);
    // The pounce result is exactly what it was: the caller pays from it.
    expect(c.pounceCatch(V(-0.5, 0))).toMatchObject({ type: 'mouse', wasStalked: true });
    expect(c.pounceCatch(V(-0.5, 0))).toBe(null); // once
    run(c, 2, V(-0.5, 0), true);
    expect(mouse.hidden).toBe(true);
    expect(mouse.group.visible).toBe(false);
    expect(hidden).toEqual([]); // caught, not got away: no "dived under cover"
    run(c, 25, V(-0.5, 0), true); // past the 20s catch cooldown
    expect(c.pounceCatch(mouse.group.position.clone())).toBe(null);
    expect(c.list).toContain(mouse);
  });

  it('with no hides it dashes away and comes back, as before', () => {
    for (const opts of [{}, { hides: [] }, { hides: [{ x: 40, z: 0 }] }, { hides: 'garbage' }, { hides: [null, { x: 'a' }] }]) {
      const c = createCritters(scene, [{ type: 'mouse', x: 0, z: 0 }], opts); // patrol 0..6 on x
      const mouse = byType(c, 'mouse');
      frame(c, V(-3, 0));
      expect(mouse.fleeing).toBe(true);
      expect(mouse.cooldown).toBeCloseTo(3, 1); // the pounce-tag dash's 3s, one frame in
      const x0 = mouse.group.position.x;
      run(c, 1, V(-30, 0)); // the dash runs FROM the cat
      expect(mouse.group.position.x).toBeGreaterThan(x0 + 5);
      run(c, 2.2, V(-30, 0));
      expect(mouse.fleeing).toBe(false);
      expect(mouse.hidden).toBeFalsy();
      expect(mouse.group.visible).toBe(true);
      // Back on its patrol line.
      expect(mouse.group.position.x).toBeGreaterThanOrEqual(0);
      expect(mouse.group.position.x).toBeLessThanOrEqual(6);
      expect(mouse.group.position.z).toBeCloseTo(0, 5);
      // And a pounce-tag with no cover is the old 3s dash too.
      const tagged = createCritters(scene, [still()], opts);
      expect(tagged.pounceCatch(V(0.5, 0))).toMatchObject({ type: 'mouse', wasStalked: false });
      expect(byType(tagged, 'mouse').cooldown).toBe(3);
      run(tagged, 4, V(-30, 0));
      expect(byType(tagged, 'mouse').hidden).toBeFalsy();
      expect(byType(tagged, 'mouse').group.visible).toBe(true);
    }
  });

  it('birds are untouched', () => {
    // A fingerprint of every non-prey critter's position at seven frames,
    // recorded off the pre-Task-13 critters.js (4687ee5) with exactly this run
    // (which already passed hides/onHide — the old module ignored them). The
    // run is seeded end to end: spawn's own phase roll goes through a seeded
    // Math.random, and it takes the cat through the flock, stalks, meows a
    // Far Call and pounces. The first bird is pounce-tagged close in at frame
    // 20, and the run goes on long past its 18s flight, so all three flyers
    // take off, fly and land back home (frames 1150 and 1499).
    const GOLDEN = [
      [[4.581207, 4.058745, 0.669688], [-2.400623, 2.420343, 2.955352], [6, 0.013861, -2], [2.473543, 0.854505, 1.017854], [-7.090357, 0, -4.32336], [1.876299, 0, 5]],
      [[13.615432, 18.058745, 3.013594], [6.929076, 16.420343, 2.694905], [6, 0.041314, -2], [0.302058, 1.092207, -0.475035], [-7.914072, 0, -5.420062], [4.2, 0, 5]],
      [[23.294958, 33.058745, 5.524922], [16.925181, 31.420343, 2.415855], [6.325466, 15.041314, -11.994702], [-0.701826, 0.817746, -0.91392], [-3.729943, 0, -3.176495], [2.02629, 0, 5]],
      [[39.362972, 57.958745, 9.693727], [33.518717, 56.320343, 1.952632], [6.865739, 39.941314, -28.585908], [0.906661, 1.062522, 0.641984], [0.391329, 0, -2.39703], [1.988077, 0, 5]],
      [[58.786554, 88.058745, 14.733126], [53.577569, 86.420343, 1.392672], [7.51884, 70.041314, -48.641944], [0.788814, 0.667614, -1.828814], [2.127921, 0, -0.285571], [3.274235, 0, 5]],
      [[2, 0.061317, 0], [-4, 0.044612, 3], [8.061283, 95.041314, -65.299781], [0.172622, 1.099925, 2.491345], [-5.492445, 0, -4.065475], [3.224207, 0, 5]],
      [[2, 0.06108, 0], [-4, 0.073037, 3], [6, 0.036997, -2], [2.29783, 0.983953, -0.456675], [-7.993217, 0, -5.835427], [3.587733, 0, 5]],
    ];
    const spawns = [
      { type: 'bird', x: 2, z: 0 }, { type: 'bird', x: -4, z: 3 },
      { type: 'seagull', x: 6, z: -2 }, { type: 'butterfly', x: 1, z: 1 },
      { type: 'duck', x: -6, z: -6 }, { type: 'crab', x: 3, z: 5 },
      { type: 'mouse', x: 0, z: 2 },
    ];
    // the fingerprint was recorded with a duck of two balls: three.js draws each new object's id from Math.random (seeded here), so a duck
    // made of anything else moves every later phase. This test is about movement, so it builds that same two-ball duck.
    useDuckMaker((g) => { for (const r of [0.16, 0.09]) g.add(new THREE.Mesh(new THREE.SphereGeometry(r, 6, 6), new THREE.MeshStandardMaterial())); });
    const real = Math.random;
    Math.random = mulberry32(99);
    let c;
    try {
      c = createCritters(scene, spawns, { rng: mulberry32(5), hides: [{ x: 0, z: 4 }], onHide() {} });
    } finally {
      Math.random = real;
      useDuckMaker(null);
    }
    const path = (i) => V(-8 + i * 0.05, Math.sin(i / 30) * 2);
    const out = [];
    let tag = null;
    for (let i = 0; i < 1500; i++) {
      c.update(1 / 60, i / 60, path(i), path(i));
      c.markStalked(path(i), i > 300);
      if (i === 20) tag = c.pounceCatch(V(2, 0)); // right on the first bird
      if (i === 200) c.reactToMeow(path(i), { far: true });
      if (i % 50 === 0) c.pounceCatch(path(i));
      if ([60, 200, 350, 599, 900, 1150, 1499].includes(i)) {
        out.push(c.list.filter((x) => !['mouse', 'rat', 'squirrel'].includes(x.type))
          .map((x) => x.group.position.toArray().map((v) => +v.toFixed(6))));
      }
    }
    expect(tag).toMatchObject({ type: 'bird', wasStalked: false });
    expect(out).toEqual(GOLDEN);
    expect(c.list[0].fleeing).toBe(false); // the tagged bird has landed
    expect(byType(c, 'mouse').hidden).toBe(true); // and the mouse did evade, mid-flock
  });

  it('evasion draws nothing from the injected rng or from Math.random', () => {
    let draws = 0;
    const rng = () => { draws++; return 0.5; };
    const real = Math.random;
    const c = createCritters(scene, [still(), still('rat', 20, 0), still('squirrel', -20, 0)], {
      rng, hides: [HIDE, { x: 24, z: 0 }],
    });
    let rolls = 0; // spawn's own phase roll predates Task 13 and is not under test
    let sawDash = false;
    Math.random = () => { rolls++; return real(); };
    try {
      frame(c, V(-3, 0));          // the mouse bolts for cover
      run(c, 2, V(-3, 0));
      c.markStalked(V(19.5, 0), true);
      c.pounceCatch(V(19.5, 0));   // the rat is caught and hides
      run(c, 2, V(19.5, 0), true);
      // The squirrel has no cover in reach: a trotting cat sends it on the dash.
      for (let i = 0; i < 120; i++) {
        frame(c, V(-26 + i * 0.05, 0));
        if (byType(c, 'squirrel').fleeing) sawDash = true;
      }
      c.markStalked(V(-3, 0), true);
      frame(c, V(-3, 0.5), true); // a stalked startle on the way, too
      c.reactToMeow(V(0, 0), { far: true });
      run(c, 1, V(0, 0));
    } finally {
      Math.random = real;
      useDuckMaker(null);
    }
    expect(byType(c, 'mouse').hidden).toBe(true);
    expect(byType(c, 'rat').hidden).toBe(true);
    expect(byType(c, 'squirrel').hidden).toBeFalsy();
    expect(sawDash).toBe(true);
    expect(draws).toBe(0);
    expect(rolls).toBe(0);
  });

  // ---- Fix round 1: rulings R27 (startle), R28 (Far Call), R29 (still cat) --

  it('a stalking cat startles the mouse: it freezes before it bolts (R27)', () => {
    expect(PREY_STARTLE).toBe(0.5);
    const c = createCritters(scene, [still()], { hides: [HIDE] });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-6, 0), true);
    for (let x = -3; x < -1.25; x += 0.03) frame(c, V(x, 0), true); // creeping in
    expect(mouse.fleeing).toBe(false);
    frame(c, V(-1.1, 0), true);
    expect(mouse.fleeing).toBe(true); // noticed...
    run(c, PREY_STARTLE - 0.05, V(-1.1, 0), true);
    expect(mouse.group.position.x).toBe(0); // ...and frozen to the spot
    run(c, 0.3, V(-1.1, 0), true);
    expect(mouse.group.position.x).toBeGreaterThan(0.5); // then off to its cover

    // A trotting cat gets no startle: it is moving on the frame it notices.
    const t = createCritters(scene, [still()], { hides: [HIDE] });
    frame(t, V(-10, 0));
    frame(t, V(-3, 0));
    expect(byType(t, 'mouse').fleeing).toBe(true);
    expect(byType(t, 'mouse').group.position.x).toBeGreaterThan(0.1);
  });

  it('a mouse caught mid-startle is off to its cover at once', () => {
    const c = createCritters(scene, [still()], { hides: [HIDE] });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-6, 0), true);
    for (let x = -3; x <= -1.1; x += 0.03) frame(c, V(x, 0), true);
    expect(mouse.startleT).toBeGreaterThan(0);
    expect(c.pounceCatch(V(-0.3, 0))).toMatchObject({ type: 'mouse', wasStalked: true });
    frame(c, V(-0.3, 0), true);
    expect(mouse.group.position.x).toBeGreaterThan(0.05);
  });

  // The lunge as player.js runs it (9 m/s, lerped 1-0.001^dt back toward the
  // pace, hop 0.35m over 0.3s), in avatar.js's frame order: player.update ->
  // critters.update -> markStalked -> pounceTime -= dt -> pounceCatch from the
  // paws. The cat creeps (or trots) straight at the mouse and pounces
  // `reaction` seconds after the frame the mouse notices it. One pounce.
  function approach({ hideDeg, stalking, reaction, type = 'mouse' }) {
    const pace = 3.8; // tabby / black cat
    const target = stalking ? pace * 0.45 : pace;
    const a = (hideDeg * Math.PI) / 180; // 0 = cover straight behind the mouse
    const c = createCritters(scene, [still(type)], { hides: [{ x: 5 * Math.cos(a), z: 5 * Math.sin(a) }] });
    const mouse = byType(c, type);
    c.markStalked(V(-8, 0), stalking);
    let x = -8, v = target, pounceT = 0, hopT = -1, t = 0, pounceAt = -1;
    for (let f = 0; f < 600; f++) {
      t += 1 / 60;
      if (f === pounceAt) { v = 9; pounceT = 0.3; hopT = 0; }
      v += (target - v) * (1 - Math.pow(0.001, 1 / 60));
      x += v / 60;
      let y = 0;
      if (hopT >= 0) { hopT += 1 / 60; const u = hopT / 0.3; y = u < 1 ? 0.35 * 4 * u * (1 - u) : 0; }
      const cat = new THREE.Vector3(x, y, 0);
      const was = mouse.fleeing;
      c.update(1 / 60, t, cat, cat);
      if (!was && mouse.fleeing) pounceAt = f + 1 + Math.round(reaction * 60);
      c.markStalked(cat, stalking);
      if (pounceT > 0) {
        pounceT -= 1 / 60;
        if (pounceT > 0 && c.pounceCatch(V(x, 0))) return true;
        if (pounceT <= 0) return false;
      }
      if (mouse.hidden) return false;
    }
    return false;
  }

  it('stalk straight in and pounce when it notices: caught at least 4 times in 5 (R27)', () => {
    const fiveWays = [0, 45, 90, 135, 180]; // where its cover lies
    const caught = (stalking, reaction) =>
      fiveWays.filter((hideDeg) => approach({ hideDeg, stalking, reaction })).length;
    // A child's reaction, from instant to half a second.
    for (const reaction of [0, 0.3, 0.5]) expect(caught(true, reaction)).toBeGreaterThanOrEqual(4);
    // Trotting in almost never works — only when its cover is behind the cat.
    for (const reaction of [0, 0.3]) expect(caught(false, reaction)).toBeLessThanOrEqual(1);
  });

  it('a rabbit is under 0.35 m tall and can be pounce-tagged', () => {
    const c = createCritters(scene, [still('rabbit')], { hides: [HIDE] });
    const rabbit = byType(c, 'rabbit');
    rabbit.group.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(rabbit.group).max.y).toBeLessThan(0.35);
    const fiveWays = [0, 45, 90, 135, 180];
    const caught = fiveWays.filter((hideDeg) => approach({ hideDeg, stalking: true, reaction: 0.3, type: 'rabbit' })).length;
    expect(caught).toBeGreaterThanOrEqual(4);
  });

  it('a frog is under 0.2 m tall and can be pounce-tagged', () => {
    const c = createCritters(scene, [still('frog')], { hides: [HIDE] });
    const frog = byType(c, 'frog');
    frog.group.updateMatrixWorld(true);
    expect(new THREE.Box3().setFromObject(frog.group).max.y).toBeLessThan(0.2);
    const fiveWays = [0, 45, 90, 135, 180];
    const caught = fiveWays.filter((hideDeg) => approach({ hideDeg, stalking: true, reaction: 0.3, type: 'frog' })).length;
    expect(caught).toBeGreaterThanOrEqual(4);
  });

  it('a critter answering a Far Call does not notice the cat while the call lasts (R28)', () => {
    const c = createCritters(scene, [still('squirrel', 10, 0)], { hides: [{ x: 8, z: 0 }] });
    const sq = byType(c, 'squirrel');
    expect(c.reactToMeow(V(0, 0), { far: true })).toBe(1);
    // The cat fidgets on the spot (moving, so the trotting 3.5m applies) while
    // the squirrel comes over and settles 2.2m off.
    let i = 0;
    const fidget = () => frame(c, V((i++ % 2) * 0.1, 0));
    while (sq.drawT > 0.1) fidget();
    expect(sq.group.position.distanceTo(V(0, 0))).toBeLessThan(PREY_NOTICE);
    expect(sq.fleeing).toBe(false);
    // The call lapses: now it notices, and heads for cover.
    for (let k = 0; k < 300; k++) fidget();
    expect(sq.hidden).toBe(true);
  });

  it('a still cat is not a threat: noticed at the stalking distance (R29)', () => {
    expect(STILL_SPEED).toBe(0.25);
    const c = createCritters(scene, [still()], { hides: [HIDE] });
    const mouse = byType(c, 'mouse');
    // A touch player creeps up, then lets go of the stick 2m short: no stalk
    // flag, but no movement either.
    c.markStalked(V(-6, 0), true);
    for (let x = -4; x < -2; x += 0.03) frame(c, V(x, 0), true);
    run(c, 3, V(-2, 0), false);
    expect(mouse.fleeing).toBe(false);
    // Edging in at 0.2 m/s is still "stopped": noticed only at 1.2m, and
    // treated like a stalking cat all the way, startle included.
    let x = -2;
    while (!mouse.fleeing && x < -0.5) { x += 0.2 / 60; frame(c, V(x, 0), false); }
    expect(x).toBeGreaterThan(-1.25);
    expect(x).toBeLessThan(-1.15);
    expect(mouse.startleT).toBeGreaterThan(0);

    // The same spot, but the cat walks on (0.4 m/s, unstalked): that is
    // movement, so the trotting 3.5m applies — noticed at once, no startle.
    const t = createCritters(scene, [still()], { hides: [HIDE] });
    const m2 = byType(t, 'mouse');
    t.markStalked(V(-6, 0), true);
    for (let x2 = -4; x2 < -2; x2 += 0.03) frame(t, V(x2, 0), true);
    run(t, 1, V(-2, 0), false);
    expect(m2.fleeing).toBe(false);
    frame(t, V(-2 + 0.4 / 60, 0), false);
    expect(m2.fleeing).toBe(true);
    expect(m2.startleT).toBe(0);
  });

  // ---- Fix round 2 -----------------------------------------------------------

  it('a called critter stays calm after the call, until the cat has been away (R32)', () => {
    const c = createCritters(scene, [still('squirrel', 10, 0)], { hides: [{ x: 8, z: 0 }] });
    const sq = byType(c, 'squirrel');
    expect(c.reactToMeow(V(0, 0), { far: true })).toBe(1);
    // The cat fidgets on the spot (moving: the trotting 3.5m applies) while
    // the squirrel comes over, settles 2.2m off, and the call runs out.
    let i = 0;
    const fidget = (x) => frame(c, V(x + (i++ % 2) * 0.05, 0));
    while (sq.drawT > 0) fidget(0);
    expect(sq.calm).toBe(true);
    // Trotting 2m from it as it heads home: no bolt, no hide.
    for (let k = 0; k < 30; k++) fidget(sq.group.position.x - 2);
    expect(sq.fleeing).toBe(false);
    expect(sq.hidden).toBeFalsy();
    // The cat walks off past 3.5m...
    let x = sq.group.position.x - 2;
    while (sq.group.position.distanceTo(V(x, 0)) <= PREY_NOTICE + 0.2) { x -= 0.05; frame(c, V(x, 0)); }
    expect(sq.calm).toBe(false);
    // ...and comes back at a trot: it bolts as normal.
    for (let k = 0; k < 600 && !sq.fleeing; k++) { x += 0.07; frame(c, V(x, 0)); }
    expect(sq.fleeing).toBe(true);
    run(c, 3, V(x, 0));
    expect(sq.hidden).toBe(true);
  });

  it('a called critter is calm only until it is home again (R32)', () => {
    const c = createCritters(scene, [still('squirrel', 10, 0)], { hides: [{ x: 8, z: 0 }] });
    const sq = byType(c, 'squirrel');
    c.reactToMeow(V(0, 0), { far: true });
    let i = 0;
    const tag = (x) => frame(c, V(x + (i++ % 2) * 0.05, 0));
    while (sq.drawT > 0) tag(0);
    // The cat trots along 2m behind it all the way home.
    let frames = 0;
    while (!sq.anchor.equals(sq.anchorHome)) {
      tag(sq.group.position.x - 2);
      frames++;
      if (!sq.anchor.equals(sq.anchorHome)) expect(sq.fleeing).toBe(false);
    }
    expect(frames).toBeGreaterThan(60); // a real trip home (7.8m at 2.2 m/s)
    // Home — on the very frame it arrives, the grace is over, and a cat
    // trotting 2m off is noticed.
    expect(sq.calm).toBe(false);
    expect(sq.fleeing).toBe(true);
  });

  it('a perch snap is not movement: a still cat that hops up does not scare a mouse', () => {
    expect(CAT_SPEED_CAP).toBe(12);
    const c = createCritters(scene, [still()], { hides: [HIDE] });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-6, 0), true);
    for (let x = -4; x < -2; x += 0.03) frame(c, V(x, 0), true);
    run(c, 1, V(-2, 0), false); // stopped, thumb off
    // interactions.js snaps the cat onto a perch in one frame: 0.5m in 1/60s
    // reads as 30 m/s. It keeps the last reading — still — so 1.5m is safe.
    frame(c, V(-1.5, 0), false);
    run(c, 2, V(-1.5, 0), false);
    expect(mouse.fleeing).toBe(false);
    // A real step (0.15m in a frame, 9 m/s — the lunge) is movement.
    frame(c, V(-1.35, 0), false);
    expect(mouse.fleeing).toBe(true);
    expect(mouse.startleT).toBe(0); // a moving cat: no startle
  });

  it('does not freeze on top of its own cover: it is simply in', () => {
    const hidden = [];
    const c = createCritters(scene, [still()], { hides: [{ x: 0.3, z: 0 }], onHide: (x) => hidden.push(x) });
    const mouse = byType(c, 'mouse');
    c.markStalked(V(-6, 0), true);
    for (let x = -3; x < -1.25; x += 0.03) frame(c, V(x, 0), true);
    expect(mouse.fleeing).toBe(false);
    frame(c, V(-1.1, 0), true); // a stalking cat: would normally startle it
    expect(mouse.hidden).toBe(true);
    expect(hidden).toEqual([mouse]);
  });

  it('a critter caught with no cover in reach, that later gets away to cover, still toasts', () => {
    // A squirrel patrolling (0,0)..(20,0); its only cover is at (19,0), out of
    // reach (>15m) from the west end, in reach from most of the line.
    const hidden = [];
    const c = createCritters(scene, [{ type: 'squirrel', x: 0, z: 0, x2: 20, z2: 0 }], {
      hides: [{ x: 19, z: 0 }], onHide: (x) => hidden.push(x),
    });
    const sq = byType(c, 'squirrel');
    sq.phase = -Math.PI / 2; // at t = 0 it stands at the west end
    let t = 0;
    const tick = (cat) => { t += 1 / 60; c.update(1 / 60, t, cat, cat); c.markStalked(cat, false); };
    tick(V(-50, 0));
    expect(sq.group.position.x).toBeLessThan(0.1);
    expect(c.pounceCatch(sq.group.position.clone())).toMatchObject({ type: 'squirrel', wasStalked: false });
    expect(sq.tagged).toBe(true);
    expect(sq.hideAt).toBe(null); // no cover from here: the old dash
    while (sq.fleeing) tick(V(-50, 0));
    expect(sq.tagged).toBe(false); // the catch is over
    expect(sq.hidden).toBeFalsy();
    // Later it is in reach of cover and a trotting cat comes by: it gets away.
    let k = 0;
    while (!sq.hidden && k < 600) {
      const p = sq.group.position;
      tick(V(p.x - 2 + (k++ % 2) * 0.05, 0));
    }
    expect(sq.hidden).toBe(true);
    expect(hidden).toEqual([sq]);
  });
});

// ---------------------------------------------------------------------------
// Gorge part 2, Task 7 (G9) — a mountain goat that only bolts.
//
// It lives on the shoulder (ground 14), notices a cat at GOAT_NOTICE measured
// in 2D (the cat on the clifftop is 2 m below it), bounds off at 7 m/s and
// hides on its own level. It comes on about half the days, decided by the date
// alone, and can't be stalked, pounced or called.
// ---------------------------------------------------------------------------

describe('createCritters — the mountain goat (Gorge G9)', () => {
  const ground = gorgeGround();
  const GOAT = { type: 'goat', x: 4, z: -16, x2: 4, z2: -16 };
  const GOAT_HIDE = { x: 8, z: -12.5 };
  const bound = (t) => 0.25 * Math.abs(Math.sin(9 * t));
  const catAt = (x, z) => new THREE.Vector3(x, ground.y(x, z), z);
  const d2 = (a, b) => Math.hypot(a.x - b.x, a.z - b.z);
  let clockT = 0;

  // One frame; checks the goat's height and that it never steps over a rim.
  function frame(c, goat, cat, last) {
    clockT += 1 / 60;
    c.update(1 / 60, clockT, cat, cat);
    c.markStalked(cat, false);
    const p = goat.group.position;
    expect(ground.y(p.x, p.z)).toBe(SHOULDER);
    expect(p.y).toBe(SHOULDER + (goat.fleeing ? bound(clockT) : 0));
    expect(ground.canStep(last.x, last.z, p.x, p.z)).toBe(true);
    last.x = p.x;
    last.z = p.z;
  }

  // The cat walks north (-z to +z) along the clifftop at a trot until the goat bolts.
  function walkUp(c, goat, last) {
    let z = -24;
    while (!goat.fleeing && z < -19) {
      z += 0.06;
      expect(ground.y(4, z)).toBe(CLIFFTOP);
      frame(c, goat, catAt(4, z), last);
    }
    return catAt(4, z);
  }

  it('a goat on the shoulder bolts when a cat on the clifftop comes within 6 m in 2D, and hides on the shoulder', () => {
    expect(GOAT_NOTICE).toBe(6);
    const hidden = [];
    const c = createCritters(scene, [GOAT], { ground, hides: propsFor('gorge').hides, onHide: (x) => hidden.push(x) });
    const goat = c.list[0];
    const last = { x: 4, z: -16 };
    expect(goat.group.position.y).toBe(SHOULDER);
    const cat = walkUp(c, goat, last);
    expect(goat.fleeing).toBe(true);
    // Noticed (from where it stood) the moment the 2D distance is under 6,
    // while the 3D one is still over; it is off in that same frame.
    const stood = new THREE.Vector3(GOAT.x, SHOULDER, GOAT.z);
    expect(d2(cat, stood)).toBeLessThan(GOAT_NOTICE);
    expect(d2(cat, stood)).toBeGreaterThan(GOAT_NOTICE - 0.1);
    expect(cat.distanceTo(stood)).toBeGreaterThan(GOAT_NOTICE);
    expect(goat.hideAt.x).toBe(GOAT_HIDE.x);
    expect(goat.hideAt.z).toBe(GOAT_HIDE.z);

    let frames = 0;
    let peak = 0;
    while (!goat.hidden && frames < 120) {
      frame(c, goat, cat, last);
      if (goat.fleeing) peak = Math.max(peak, goat.group.position.y - SHOULDER);
      frames++;
    }
    expect(goat.hidden).toBe(true);
    expect(frames).toBeLessThan(60); // 5.3 m at 7 m/s
    expect(peak).toBeGreaterThan(0.2); // it bounds
    expect(d2(goat.group.position, GOAT_HIDE)).toBeLessThanOrEqual(HIDE_REACH);
    expect(goat.group.position.y).toBe(SHOULDER); // landed
    expect(hidden).toEqual([goat]);
  });

  it('a goat never runs for a hide on another level', () => {
    // The map's floor hides, and one on the floor 4 m from the goat, the
    // nearest of all and well inside HIDE_SEARCH.
    const NEAR_FLOOR = { x: 0, z: -16 };
    expect(ground.y(NEAR_FLOOR.x, NEAR_FLOOR.z)).toBe(0);
    const floorHides = [NEAR_FLOOR, ...propsFor('gorge').hides.filter((h) => ground.y(h.x, h.z) === 0)];
    const c = createCritters(scene, [GOAT], { ground, hides: floorHides });
    const goat = c.list[0];
    const last = { x: 4, z: -16 };
    walkUp(c, goat, last);
    expect(goat.fleeing).toBe(true);
    expect(goat.hideAt).toBe(null);
    // The cat backs off out of reach; the goat bounds away, then stops.
    const away = catAt(4, -24);
    let fled = 0;
    for (let f = 0; f < 5 * 60; f++) {
      frame(c, goat, away, last);
      expect(goat.hideAt ?? null).toBe(null); // never the floor's cover
      if (goat.fleeing) fled++;
    }
    expect(fled).toBeGreaterThan(2.5 * 60);
    expect(fled).toBeLessThan(3.5 * 60);
    expect(goat.fleeing).toBe(false);
    expect(goat.hidden).toBeFalsy();
    expect(goat.group.position.y).toBe(SHOULDER);
  });

  it('with no ground, hides are chosen exactly as before', () => {
    // Two hides 5 m off on either side: the first listed wins the tie, as it
    // always has, with no ground and with the flat ground passed in.
    for (const opts of [{}, { ground: FLAT_GROUND }]) {
      for (const [a, b] of [[{ x: 5, z: 0 }, { x: -5, z: 0 }], [{ x: -5, z: 0 }, { x: 5, z: 0 }]]) {
        const c = createCritters(scene, [{ type: 'mouse', x: 0, z: 0, x2: 0, z2: 0 }], { ...opts, hides: [a, b, { x: 0, z: 9 }] });
        const mouse = c.list[0];
        c.update(1 / 60, 1, V(0, -3), V(0, -3));
        expect(mouse.fleeing).toBe(true);
        expect([mouse.hideAt.x, mouse.hideAt.z]).toEqual([a.x, a.z]);
      }
    }
  });

  it("a goat can't be stalked, pounced or called", () => {
    const c = createCritters(scene, [GOAT], { ground, hides: propsFor('gorge').hides });
    const goat = c.list[0];
    const right = catAt(4, -16.5); // right beside it (as if she got there)
    c.markStalked(right, true);
    expect(goat.stalkClose).toBeFalsy();
    expect(c.pounceCatch(goat.group.position.clone())).toBe(null);
    expect(c.nearest(goat.group.position.clone(), 10)).toBe(null);
    expect(c.reactToMeow(catAt(4, -24), { far: true })).toBe(0);
    expect(goat.anchorTo).toBe(null);
  });

  it('is under 0.95 m tall', () => {
    const c = createCritters(scene, [{ type: 'goat', x: 0, z: 0 }], {});
    const g = c.list[0].group;
    g.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(g);
    expect(box.max.y).toBeLessThan(0.95);
    expect(box.max.y).toBeGreaterThan(0.7);
  });

  it('the goat comes on some days only', () => {
    expect(GOAT_DAY_SHARE).toBe(0.5);
    const days = [];
    const d = new Date('2026-11-01T00:00:00Z');
    for (let i = 0; i < 365; i++) {
      days.push(d.toISOString().slice(0, 10));
      d.setUTCDate(d.getUTCDate() + 1);
    }
    const real = Math.random;
    let rolls = 0;
    Math.random = () => { rolls++; return real(); };
    let on;
    try {
      on = days.filter((day) => goatToday(day));
      for (const day of days) expect(goatToday(day)).toBe(goatToday(day));
    } finally {
      Math.random = real;
      useDuckMaker(null);
    }
    expect(rolls).toBe(0);
    expect(on.length / 365).toBeGreaterThanOrEqual(0.3);
    expect(on.length / 365).toBeLessThanOrEqual(0.7);
    expect(on.length).toBeGreaterThan(0);
    expect(on.length).toBeLessThan(365);
  });

  it('a walk built on a no-goat day has no goat and no goat-leap moment, and walkRng draws the same', async () => {
    vi.stubGlobal('document', {
      addEventListener() {},
      createElement: () => ({
        width: 0,
        height: 0,
        getContext: () => new Proxy({}, {
          get: (_t, key) => {
            if (key === 'getImageData') return (_x, _y, w, h) => ({ data: new Uint8ClampedArray(w * h * 4) });
            if (key === 'measureText') return () => ({ width: 0 });
            if (key === 'createLinearGradient' || key === 'createRadialGradient') return () => ({ addColorStop: () => {} });
            return () => {};
          },
          set: () => true,
        }),
      }),
    });
    try {
      const { build } = await import('../src/world/gorge.js');
      const days = [];
      const d = new Date('2026-11-01T00:00:00Z');
      for (let i = 0; i < 30; i++) {
        days.push(d.toISOString().slice(0, 10));
        d.setUTCDate(d.getUTCDate() + 1);
      }
      const goatDay = days.find((day) => goatToday(day));
      const noGoatDay = days.find((day) => !goatToday(day));
      // The part of startWalk that matters, in its order: build, the day's goat,
      // then the critters on walkRng (dusk fireflies make it draw).
      const walk = (day) => {
        const area = build(new THREE.Scene());
        let draws = 0;
        const walkRng = () => { draws++; return 0.5; };
        Object.assign(area, goatForDay(area, day));
        const critters = createCritters(scene, area.critterSpawns, {
          rng: walkRng, spawnFireflies: true, hides: propsFor('gorge').hides, ground: area.ground,
        });
        return { area, critters, draws };
      };
      const yes = walk(goatDay);
      const no = walk(noGoatDay);
      expect(yes.area.critterSpawns.filter((s) => s.type === 'goat')).toHaveLength(1);
      expect(yes.area.moments.map((m) => m.id)).toContain('goat-leap');
      expect(no.critters.list.filter((x) => x.type === 'goat')).toHaveLength(0);
      expect(no.area.critterSpawns.filter((s) => s.type === 'goat')).toHaveLength(0);
      expect(no.area.moments.map((m) => m.id)).not.toContain('goat-leap');
      // Everything else is as built, and the goat's hide stays.
      expect(no.area.critterSpawns).toEqual(yes.area.critterSpawns.filter((s) => s.type !== 'goat'));
      expect(no.area.moments).toEqual(yes.area.moments.filter((m) => m.id !== 'goat-leap'));
      expect(propsFor('gorge').hides).toContainEqual(GOAT_HIDE);
      expect(no.draws).toBe(yes.draws);
      expect(goatForDay.length).toBe(2); // (area, date): no rng to draw from
      // On a goat day the area is untouched.
      const fresh = build(new THREE.Scene());
      expect(goatForDay(fresh, goatDay)).toEqual({ critterSpawns: fresh.critterSpawns, moments: fresh.moments });
      expect(goatForDay(fresh, goatDay).critterSpawns).toBe(fresh.critterSpawns);
    } finally {
      vi.unstubAllGlobals();
    }
  });

  it('walk.js drops the goat on a no-goat Gorge day', () => {
    const src = readSource('src/game/walk.js');
    expect(readSource('src/game/walkbuild.js')).toMatch(/import \{[^}]*\bgoatForDay\b[^}]*\} from '\.\.\/critters\.js'/); // the place build lives in walkbuild.js (review F)
    expect(src).toMatch(/areaId === 'gorge'\) Object\.assign\(areaData, goatForDay\(areaData, /);
  });
});

// The friendly neighbours are lifelike people (src/people/, lifelike people;
// the box-and-ball figure retired in Task 16). The kit comes from the place's
// pack in a walk (opts.people); these tests pass it as the walk does. One
// mesh a person, the look from the spot (never a roll), and the same 41 real
// Math.random draws the peg and the old figure took. (Hair over the eyes and
// the parts' other shapes are held in test/people.parts.test.js.)
const HEIGHTS = { child: [1.16, 1.42], older: [1.55, 1.78], adult: [1.6, 1.85] };
const firstSpot = (kind, z = 0) => { for (let x = 0; x < 400; x++) if (spotKind({ x, z }) === kind) return { x, z }; throw new Error(kind); };

describe('villagers are people', () => {
  const build = (x, z, extra = {}) => createCritters(scene, [{ type: 'villager', x, z }], { rng: mulberry32(7), people: createPeopleKit, ...extra }).list[0];
  const draws = (fn) => {
    const real = Math.random;
    let n = 0;
    Math.random = () => { n++; return real(); };
    try { fn(); } finally { Math.random = real; }
    return n;
  };

  it('consumes exactly as many Math.random draws as the old peg (41, measured before the change)', () => {
    for (const kind of ['adult', 'older', 'child']) {
      const { x, z } = firstSpot(kind);
      expect(draws(() => createCritters(scene, [{ type: 'villager', x, z }], { rng: mulberry32(7), people: createPeopleKit })), kind).toBe(41);
    }
  });

  it('is one mesh a person (a pair is two), standing within its kind\'s height', () => {
    for (const kind of ['adult', 'older', 'child']) {
      const { x, z } = firstSpot(kind);
      const v = build(x, z);
      expect(v.people).toHaveLength(kind === 'child' ? 2 : 1);
      expect(v.group.children).toEqual(v.people.map((p) => p.figure));
      for (const p of v.people) {
        const meshes = [];
        p.figure.traverse((o) => { if (o.isMesh) meshes.push(o); });
        expect(meshes, kind).toEqual([p.mesh]);
        expect(p.mesh.isSkinnedMesh).toBe(true);
        const [lo, hi] = HEIGHTS[p.look.kind];
        expect(p.look.height, `${kind}: ${p.look.kind}`).toBeGreaterThanOrEqual(lo);
        expect(p.look.height, `${kind}: ${p.look.kind}`).toBeLessThanOrEqual(hi);
        // the head's top is where the look says: the head bone is near the top, never above it
        p.figure.updateMatrixWorld(true);
        const head = p.bones.head.getWorldPosition(new THREE.Vector3()).y - v.group.position.y;
        expect(head).toBeGreaterThan(0.8 * p.look.height);
        expect(head).toBeLessThan(p.look.height);
      }
      // a child spot is a grown-up with the child; any other spot is its own kind
      if (kind === 'child') {
        expect(v.people[0].look.kind).not.toBe('child');
        expect(v.people[1].look.kind).toBe('child');
      } else expect(v.people[0].look.kind).toBe(kind);
    }
  });

  it('stands with its hands down, and raises one to wave when she comes near', () => {
    const { x, z } = firstSpot('adult');
    const crit = createCritters(scene, [{ type: 'villager', x, z }], { people: createPeopleKit });
    const v = crit.list[0];
    const p = v.people[0];
    const hands = () => {
      p.figure.updateMatrixWorld(true);
      return ['handL', 'handR'].map((n) => p.bones[n].getWorldPosition(new THREE.Vector3()).y);
    };
    const shoulder = () => p.bones.upperArmR.getWorldPosition(new THREE.Vector3()).y;
    const run = (frames, at, t0) => {
      let t = t0;
      for (let i = 0; i < frames; i++) { t += 1 / 60; crit.update(1 / 60, t, at, at, null); }
      return t;
    };
    let t = run(90, V(x + 30, z + 30), 0);
    expect(v.poseMode).toBe('stand');
    for (const y of hands()) expect(y).toBeLessThan(shoulder() - 0.3); // both down by the hips
    t = run(90, V(x + 1.5, z - 1.5), t); // she comes within the wave's 5 m
    expect(v.poseMode).toBe('wave');
    expect(Math.max(...hands())).toBeGreaterThan(shoulder() + 0.2); // a hand up in the air
  });

  it('chooses its look from its spawn, the same every time', () => {
    const positions = (v) => Array.from(v.people[0].mesh.geometry.getAttribute('position').array);
    const a = build(4, 0);
    const a2 = build(4, 0);
    const b = build(10, 3);
    expect(a.people[0].look).toEqual(personFor({ x: 4, z: 0 }));
    expect(a2.people[0].look).toEqual(a.people[0].look);
    expect(positions(a2)).toEqual(positions(a));
    expect(b.people[0].look).not.toEqual(a.people[0].look);
    // whatever the rng, the motion stream or the camera: the spot decides
    const c = build(4, 0, { rng: mulberry32(99), motionRng: mulberry32(3) });
    expect(c.people[0].look).toEqual(a.people[0].look);
  });

  it('handed no people (a Node test that passes none), a villager is its group alone: no figure, no person', () => {
    const real = Math.random;
    let n = 0;
    Math.random = () => { n++; return real(); };
    let crit;
    try { crit = createCritters(scene, [{ type: 'villager', x: 4, z: 0, standOff: { x: 1, z: -1 } }]); } finally { Math.random = real; }
    expect(n).toBe(5); // its idle phase and its group's uuid
    const v = crit.list[0];
    expect(v.figure).toBeUndefined();
    expect(v.people).toBeUndefined();
    expect(v.group.children).toEqual([]);
    expect(villagerPos(v, new THREE.Vector3()).toArray()).toEqual([4, 0, 0]);
    expect(crit.bumps).toEqual([]);
    expect(() => crit.update(1 / 60, 1 / 60, V(4, 0.5), V(4, 0.5), null)).not.toThrow();
  });
});

describe('a villager steps out of its spawn (polish-places)', () => {
  const world = (o) => { const p = new THREE.Vector3(); o.updateWorldMatrix(true, false); return o.getWorldPosition(p); };
  const dad = { type: 'villager', ...firstSpot('adult', 27) };
  const town = (defs) => createCritters(scene, defs, { people: createPeopleKit });
  const meshPositions = (c) => c.people.map((p) => Array.from(p.mesh.geometry.getAttribute('position').array));

  it('the figure stands at its standOff and the group stays on the spawn', () => {
    const c = town([{ ...dad, standOff: { x: 1.1, z: -1.3 } }]).list[0];
    expect(c.group.position.x).toBe(dad.x);
    expect(c.group.position.y).toBe(0);
    expect(c.group.position.z).toBe(27);
    const w = world(c.figure);
    expect([w.x, w.y, w.z].map((v) => +v.toFixed(6))).toEqual([dad.x + 1.1, 0, 25.7]);
    expect(c.group.userData.figure).toBe(c.figure);
    expect(c.figure).toBe(c.people[0].figure);
    expect(c.figure.parent).toBe(c.group);
    expect(c.people[0].mesh.parent).toBe(c.figure);
  });

  it('a villager with no standOff stands on its spawn, the same person', () => {
    const c = town([dad]).list[0];
    expect(c.figure.position.toArray()).toEqual([0, 0, 0]);
    expect(c.group.children).toEqual([c.figure]);
    c.group.position.set(dad.x, 0.3, 27);
    c.group.rotation.y = 0.7;
    c.group.updateMatrixWorld(true);
    expect(world(c.figure).toArray()).toEqual(c.group.position.toArray());
    const m = c.people[0].mesh;
    m.updateMatrix();
    const direct = c.group.matrixWorld.clone().multiply(c.figure.matrix).multiply(m.matrix);
    m.matrixWorld.elements.forEach((e, i) => expect(e).toBeCloseTo(direct.elements[i], 9));
    // a standOff moves the figure, never its shape or its look
    const off = town([{ ...dad, standOff: { x: 2, z: 1 } }]).list[0];
    expect(meshPositions(off)).toEqual(meshPositions(c));
    expect(off.people[0].look).toEqual(c.people[0].look);
  });

  it('villagerPos is the figure for a standOff villager, the group otherwise', () => {
    const off = town([{ ...dad, standOff: { x: 1.5, z: -1.4 } }]).list[0];
    const out = new THREE.Vector3();
    expect(villagerPos(off, out)).toBe(out);
    expect(out.toArray().map((v) => +v.toFixed(6))).toEqual([dad.x + 1.5, 0, 25.6]);
    const plain = town([dad]).list[0];
    expect(villagerPos(plain, out).toArray()).toEqual([dad.x, 0, 27]);
    expect(villagerPos({ group: plain.group }, out).toArray()).toEqual([dad.x, 0, 27]);
  });

  it('a standOff villager waves and is dismayed by what is near its figure, not its spawn', () => {
    const crit = town([{ ...dad, standOff: { x: 1.5, z: -1.4 } }]);
    const c = crit.list[0];
    const near = new THREE.Vector3(dad.x + 2.2, 0, 24.9); // 1 m from the figure, 3.3 m from the group
    crit.dismayNear(near, 2);
    expect(c.meowWaveT).toBe(1.5);
    c.meowWaveT = 0;
    crit.dismayNear(new THREE.Vector3(dad.x, 0, 27), 1); // on the spawn, 2 m from the figure
    expect(c.meowWaveT).toBe(0);
  });

  it('removing a villager hides its figure', () => {
    const crit = town([dad]);
    const c = crit.list[0];
    crit.dispose(); // removes every critter
    expect(c.figure.visible).toBe(false);
  });

  it('other critters have no figure', () => {
    expect(createCritters(scene, [{ type: 'bird', x: 1, z: 1 }]).list[0].figure).toBeUndefined();
  });

  it('a pounced pigeon (a bird spawn with labelAs) keeps its shown name', () => {
    const c = createCritters(scene, [{ type: 'bird', labelAs: 'pigeon', x: 2, z: 0 }], { rng: mulberry32(5) });
    const res = c.pounceCatch(V(2, 0));
    expect(res.type).toBe('bird');
    expect(res.def.labelAs).toBe('pigeon');
    expect(critterLabel(res)).toBe('a cooing pigeon');
  });

  it('building a villager draws on Math.random exactly as before', () => {
    const count = (def) => {
      const real = Math.random; let n = 0;
      Math.random = () => { n++; return real(); };
      try { createCritters(scene, [def], { people: createPeopleKit }); } finally { Math.random = real; }
      return n;
    };
    const plain = count(dad);
    expect(count({ ...dad, standOff: { x: 1.5, z: -1.4 } })).toBe(plain);
    expect(plain).toBe(41); // the same 41 the peg-era test above pins
  });
});

// The frame loop walks the live list by index (no copy a frame). A finished
// dash removes its runner mid-loop; the critter after it must still get its
// frame, exactly as when the loop walked a copy.
describe('a dash runner leaving mid-frame', () => {
  it('the runner behind it still moves that frame, and both leave on time', () => {
    const c = createCritters(scene, []);
    c.playMoment({ from: { x: 0, z: 0 }, x: 10, z: 0 });
    const first = c.list[0];
    let frames = 0;
    const step = () => { c.update(1 / 60, frames / 60, V(50, 50), V(50, 50)); frames++; };
    for (let i = 0; i < 60; i++) step(); // one second in, a second runner starts behind the first
    c.playMoment({ from: { x: 0, z: 5 }, x: 10, z: 5 });
    const second = c.list[1];
    expect(c.list).toEqual([first, second]);
    while (c.list.includes(first)) step();
    // the frame the first one left, the second one (after it in the list) still ran
    expect(second.moment.t).toBeCloseTo((frames - 60) / 60, 6);
    expect(c.list).toEqual([second]);
    while (c.list.includes(second)) step();
    expect(c.list).toEqual([]);
  });
});

// A critter that leaves mid-walk (caught, or a moment that has dashed past) is
// out of the scene before the walk's sweep, so remove() has to free it itself.
describe('a critter that leaves mid-walk', () => {
  it('is freed: geometry and material of every mesh', () => {
    const c = createCritters(scene, [], { spawnFireflies: true, rng: mulberry32(7) });
    const fly = c.list.find((x) => x.type === 'firefly');
    const held = [];
    fly.group.traverse((o) => { if (o.isMesh) held.push(o.geometry, o.material); });
    expect(held.length).toBeGreaterThan(0);
    const freed = new Set();
    for (const r of held) r.addEventListener('dispose', () => freed.add(r));
    expect(c.catchAt(fly.group.position.clone())).toBeTruthy();
    expect(freed.size).toBe(new Set(held).size);
  });
});
