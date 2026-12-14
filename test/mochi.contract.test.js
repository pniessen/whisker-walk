// Mochi, the goat kid: the one contract for her small pure rules (the test diet, step 21; docs/test-diet.md).
// Folded from mochi.follow, mochi.hayrules and mochi.lesson: each block below is one of them, assertion for assertion.
// A new Mochi rule adds rows or a describe block here, not a new test file. Walk simulations and the save stay in their own files.
import { describe, it, expect } from 'vitest';
import * as F from '../src/placestory/mochi/follow.js';
import * as R from '../src/placestory/mochi/hayrules.js';
import * as L from '../src/placestory/mochi/lesson.js';
import * as P from '../src/placestory/mochi/pose.js';

// ---------- the follower (src/placestory/mochi/follow.js) ----------
// She walks the cat’s own track, keeps her distance, never gets in the way,
// and is put back out of view when she cannot keep up (design 4.2 rule 3).
describe('the follower', () => {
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
});

// ---------- the Hayloft’s rules (src/placestory/mochi/hayrules.js) ----------
// The goat’s clock, and Mochi’s four hops a beat behind the cat.
describe('the Hayloft rules', () => {
  const DT = 0.05;
  // runs `secs`, with the cat on `landing`; returns the events
  function run(climb, clock, secs, landing, onEvent) {
    const evs = [];
    for (let t = 0; t < secs; t += DT) {
      climb.catAt(landing());
      clock.update(DT);
      const e = climb.update(DT, clock.shuddering());
      clock.help(climb.worst());
      if (e) { evs.push(e); onEvent?.(e); }
    }
    return evs;
  }

  describe('the goat clock', () => {
    it('rests, tells (backs up and lowers its head), butts and shakes the stack, then rests again', () => {
      const c = R.createGoatClock();
      const seen = [];
      for (let t = 0; t < 12; t += DT) { const e = c.update(DT); if (e) seen.push([e, +t.toFixed(2)]); if (c.shuddering()) seen.push('shake'); }
      const names = seen.filter((x) => Array.isArray(x)).map((x) => x[0]);
      expect(names.slice(0, 4)).toEqual(['tell', 'butt', 'tell', 'butt']);
      expect(seen.includes('shake')).toBe(true);
      expect(seen[0][1]).toBeGreaterThan(R.REST_S - 0.1); // the first tell comes after a rest
      expect(c.s.butts).toBe(2);
    });
    it('the tell comes before the butt by TELL_S, and the shudder lasts BUTT_S', () => {
      const c = R.createGoatClock();
      let tellAt = 0; let buttAt = 0; let endAt = 0; let t = 0;
      for (; t < 12 && !endAt; t += DT) {
        const e = c.update(DT);
        if (e === 'tell') tellAt = t;
        if (e === 'butt') buttAt = t;
        if (buttAt && !c.shuddering()) endAt = t;
      }
      expect(buttAt - tellAt).toBeCloseTo(R.TELL_S, 1);
      expect(endAt - buttAt).toBeCloseTo(R.BUTT_S, 1);
    });
    it('silent help: after three tumbles at one landing it waits longer, after six it wanders off', () => {
      const c = R.createGoatClock();
      c.help(2); expect(c.s.wait).toBe(1);
      c.help(3); expect(c.s.wait).toBe(R.WAIT_LONGER);
      expect(c.s.phase).not.toBe('away');
      c.help(6); expect(['away', 'tell', 'butt']).toContain(c.s.phase); // (it goes at the next rest)
      for (let i = 0; i < 400; i++) { c.update(DT); c.help(6); }
      expect(c.s.phase).toBe('away');
      expect(c.shuddering()).toBe(false);
      expect(c.update(5)).toBeNull(); // (it never butts again)
    });
  });

  describe('Mochi’s four hops', () => {
    it('a beat behind the cat: one hop for each landing the cat reaches, and the last is the loft', () => {
      const climb = R.createClimb();
      const clock = R.createGoatClock();
      clock.s.phase = 'away'; // (no goat: nothing shakes)
      let at = -1;
      const evs = [];
      for (let t = 0; t < 20; t += DT) {
        if (t > 0.5 && at < 0) at = 0;
        if (t > 3 && at < 1) at = 1;
        if (t > 5 && at < 2) at = 2;
        if (t > 7 && at < 3) at = 3;
        climb.catAt(at);
        const e = climb.update(DT, false);
        if (e) evs.push([e, +t.toFixed(1)]);
      }
      expect(evs.map((e) => e[0])).toEqual(['hop', 'landed', 'hop', 'landed', 'hop', 'landed', 'hop', 'done']);
      expect(evs[0][1] - 0.5).toBeGreaterThanOrEqual(R.BEAT_S - 0.1); // (a beat behind the cat's own hop)
      expect(climb.s.at).toBe(3);
      expect(climb.clean()).toBe(true);
    });
    it('a hop in the air when the stack shudders ends in the soft hay: she is back at the foot, and it counts', () => {
      const climb = R.createClimb();
      climb.catAt(0);
      let e = null;
      for (let t = 0; t < 1 && e !== 'hop'; t += DT) e = climb.update(DT, false);
      expect(e).toBe('hop');
      expect(climb.update(DT, true)).toBe('tumble');
      expect(climb.s.tumbles[0]).toBe(1);
      expect(climb.clean()).toBe(false);
      const evs = [];
      for (let t = 0; t < 4; t += DT) { const x = climb.update(DT, false); if (x) evs.push(x); }
      expect(evs).toEqual(['popped']);
      expect(climb.s.at).toBe(-1); // (the climb restarts at the foot)
      expect(climb.s.phase).toBe('wait');
      // the cat is still up on the first landing: she does not hop again on her own
      climb.catAt(0);
      for (let t = 0; t < 2; t += DT) expect(climb.update(DT, false)).toBeNull();
      // the cat comes down and goes up again: that is a fresh hop for her
      climb.catAt(-1); climb.catAt(0);
      const again = [];
      for (let t = 0; t < 2; t += DT) { const x = climb.update(DT, false); if (x) again.push(x); }
      expect(again).toEqual(['hop', 'landed']);
    });
    it('the child who hops just after a butt gets all four landings clean; one who hops into the tell may not', () => {
      // the goat: rest 3.4, tell 1.8, butt 0.5. The cat hops the moment each shudder ends.
      const climb = R.createClimb(); const clock = R.createGoatClock();
      let at = -1; let after = 0;
      for (let t = 0; t < 60 && climb.s.at < 3; t += DT) {
        const e = clock.update(DT);
        if (clock.s.phase === 'rest' && clock.s.t < DT * 1.5 && at < 3 && climb.s.phase === 'wait' && climb.s.queue.length === 0) at += 1; // just after a butt: one landing
        if (e === 'butt') after = t;
        climb.catAt(at);
        climb.update(DT, clock.shuddering());
      }
      void after;
      expect(climb.s.at).toBe(3);
      expect(climb.clean()).toBe(true);
    });
    it('the cat going down brings her down after it', () => {
      const climb = R.createClimb();
      climb.catAt(0);
      for (let t = 0; t < 1.5; t += DT) climb.update(DT, false);
      expect(climb.s.at).toBe(0);
      climb.catAt(-1);
      const evs = [];
      for (let t = 0; t < 2; t += DT) { const e = climb.update(DT, false); if (e) evs.push(e); }
      expect(evs).toEqual(['down']);
      expect(climb.s.at).toBe(-1);
    });
    it('there are four landings, as the cat’s own bale route has', () => { expect(R.LANDINGS).toBe(4); });
  });
});

// ---------- the Up lesson (src/placestory/mochi/lesson.js, pose.js) ----------
// Can’t, three shows, three tries, got it (design 4.3 and beat 2).
describe('the Up lesson and her poses', () => {
  const run = (lesson, secs, dt = 0.05) => { const evs = []; for (let t = 0; t < secs; t += dt) { const e = lesson.update(dt); if (e) evs.push(e); } return evs; };

  describe('the Up lesson', () => {
    it('goes can’t, watch, then three shows and three tries, and she makes the third', () => {
      const l = L.createLesson();
      expect(l.cant()).toBe(true);
      expect(l.s.phase).toBe('cant');
      expect(l.show()).toBeNull(); // (not while she is saying it)
      expect(run(l, L.CANT_S + 0.2)).toEqual(['watch']);
      const tries = [];
      for (let i = 1; i <= 3; i++) {
        expect(l.show()).toBe('show');
        expect(l.s.halves).toBe(2 * i);
        expect(l.show()).toBeNull(); // (a second hop during the try is not a second show)
        const evs = run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.3);
        tries.push(l.s.kind);
        expect(evs[0]).toBe('try');
        expect(evs[1]).toBe(i < 3 ? 'failed' : 'won');
      }
      expect(tries).toEqual(['early', 'near', 'win']);
      expect(l.s.learned).toBe(true);
      expect(l.s.tries).toBe(3);
      expect(l.slots()).toEqual([0, 0]); // (learned: nothing left open)
      expect(l.beat()).toBe(true); // (the pay-off holds the toasts)
      expect(run(l, L.PAYOFF_S + 0.2)).toEqual(['idle']);
      expect(l.beat()).toBe(false);
      expect(l.cant()).toBe(false); // (never again)
      expect(l.show()).toBeNull();
    });
    it('a sloppy show is half a step, so it only takes more shows', () => {
      const l = L.createLesson();
      l.cant(); run(l, L.CANT_S + 0.1);
      for (let i = 0; i < 5; i++) { expect(l.show(false)).toBe('show'); run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.2); }
      expect(l.s.halves).toBe(5);
      expect(l.s.learned).toBe(false);
      expect(l.show(false)).toBe('show');
      expect(run(l, L.TRY_DELAY_S + L.TRY_S.win + 0.2)).toContain('won');
    });
    it('says can’t at most once in two minutes, and watches for twenty seconds without a show', () => {
      const l = L.createLesson();
      expect(l.cant()).toBe(true);
      run(l, L.CANT_S + 0.1);
      expect(run(l, L.WATCH_S + 0.2)).toEqual(['idle']);
      expect(l.s.open).toBe(true); // (the lesson stays open: nothing decays)
      expect(l.cant()).toBe(false);
      run(l, L.CANT_GAP_S);
      expect(l.cant()).toBe(true);
    });
    it('picks up where it was left: the saved half-steps, and a learned lesson is done', () => {
      const l = L.createLesson({ halves: 4, open: true });
      expect(l.s.halves).toBe(4);
      l.cant(); run(l, L.CANT_S + 0.1);
      l.show();
      expect(l.s.kind).toBe('win');
      expect(l.slots()).toEqual([1, 6]);
      const done = L.createLesson({ halves: 4, open: true, learned: true });
      expect(done.cant()).toBe(false);
      expect(done.slots()).toEqual([0, 0]);
    });
    it('is only a lesson for a real hop (a kerb is not one)', () => {
      expect(L.UP_MIN_M).toBeGreaterThan(0.2);
      expect(L.UP_MIN_M).toBeLessThan(0.58); // the playground bench
    });
  });

  describe('her poses', () => {
    const sample = (fn, secs) => Array.from({ length: Math.round(secs * 30) + 1 }, (_, i) => fn(i / 30));
    it('each try is the same wiggle and leap, and ends as it says', () => {
      const win = sample((t) => P.tryPose('win', t), L.TRY_S.win);
      const last = win.at(-1);
      expect(last.u).toBe(1);
      expect(last.h).toBe(1);
      const early = sample((t) => P.tryPose('early', t), L.TRY_S.early);
      expect(Math.max(...early.map((p) => p.h))).toBeLessThan(0.6); // (the first try fails early)
      expect(early.at(-1).h).toBe(0);
      expect(early.at(-1).u).toBeLessThan(0.05);
      const near = sample((t) => P.tryPose('near', t), L.TRY_S.near);
      const reach = Math.max(...near.map((p) => p.h));
      expect(reach).toBeGreaterThan(0.7); // (the second nearly makes it)
      expect(reach).toBeLessThan(1);
      expect(near.at(-1).h).toBe(0);
      for (const p of [...win, ...early, ...near]) for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
    });
    it('every pose is finite and sits on the ground when it ends', () => {
      for (const fn of [P.bow, P.watching, P.cant, P.didIt, P.circle, P.lookAt]) for (const p of sample(fn, 4)) for (const v of Object.values(p)) expect(Number.isFinite(v)).toBe(true);
      const done = P.didIt(1);
      expect(done.y).toBeCloseTo(0, 5);
      expect(Math.abs(done.yaw - Math.PI * 2)).toBeLessThan(1e-9); // a whole turn on the spot
    });
  });
});
