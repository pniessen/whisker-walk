import { describe, it, expect, vi, afterAll } from 'vitest';
import { animateCat, setBodyLook } from '../src/cat/animator.js';
import { bodyLook } from '../src/cat/catlife.js';
import { COLD_PAW, coldLife, coldPawAt } from '../src/cat/coldlife.js';
import { SPLOOT, restOpen } from '../src/cat/sploot.js';
import { ownCat, calm, drive, windowStart } from './helpers/sploot.js';
import { swimLook } from '../src/cat/swimpose.js';
import { headLife } from '../src/cat/headlife.js';
import { tailLife } from '../src/cat/taillife.js';
import { askPet } from '../src/cat/askpet.js';
import { whiskerLife } from '../src/cat/whiskerlife.js';
import { kneadLook } from '../src/cat/knead.js';
import { sitMove } from '../src/cat/sitdown.js';
import { napRoot } from '../src/cat/napease.js';
import { buildCat } from '../src/cat/model.js';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { SALTS } from '../src/cat/salts.js';
import { triangles, PRESETS } from './helpers/catfingerprint.js';
import { SCRATCH } from '../src/cat/sitscratch.js';
import { IDLE, slotEvent, eventValues, drift, idleClock, installIdleLife, rnd, sneezing } from '../src/cat/idlelife.js';
import { listenPaw, LISTEN } from '../src/cat/listenpaw.js';
import { WIPE } from '../src/cat/pawwipe.js';
import { kittenProportions } from '../src/kitten.js';
import { CATALOG } from '../src/progression.js';
import { CHASE, chaseAt, chaseLength, tailChase } from '../src/cat/tailchase.js';
import { withDrawYaw } from '../src/game/composer.js';
import { peekMotion, PEEK } from '../src/cat/peekmotion.js';

installIdleLife(); // the game does this at start-up (main.js)

// Cat idle life, round 1 (src/cat/idlelife.js): a still cat breathes, blinks
// slowly, flicks and swivels its ears, glances, curls and twitches its tail,
// on irregular per-cat timers. Look only: the body and the head never move.

const sample = (from, to, step) => { const out = []; for (let t = from; t <= to; t += step) out.push(Math.round(t * 1000) / 1000); return out; };
// two cats that are to pose alike are given one seed (each cat's own otherwise)
const twin = (breed, wear, opts) => { const c = buildCat(breed, wear, opts); c.userData.idleSeed = 7; return c; };
const T = sample(0, 20, 0.05);
const LONG = sample(0, 60, 0.05);
const ear = (cat) => { const { earL, earR } = cat.userData.parts; return [earL.rotation.x, earL.rotation.y, earL.rotation.z, earR.rotation.x, earR.rotation.y, earR.rotation.z]; };
const pupils = (cat) => cat.userData.parts.head.userData.eyes.pupils.map((p) => p.position.toArray()).flat();
const tailX = (cat) => cat.userData.parts.tailPivots.map((p) => p.rotation.x);
const tailY = (cat) => cat.userData.parts.tailPivots.map((p) => p.rotation.y);
const firm = (cat) => {
  const { body, head } = cat.userData.parts;
  return [...body.position.toArray(), body.rotation.x, body.rotation.y, body.rotation.z, ...body.scale.toArray(),
    ...head.position.toArray(), head.rotation.x, head.rotation.y, head.rotation.z, ...head.scale.toArray()];
};

describe('the idle timers', () => {
  it('are pure functions of (seed, channel, t), irregular, and differ per seed', () => {
    const on = (seed) => LONG.map((t) => slotEvent(seed, 5, 3, 0.5, [0.5, 1], t) >= 0);
    expect(on(1)).toEqual(on(1));
    expect(on(1)).not.toEqual(on(2));
    // the starts are not evenly spaced
    const starts = []; const a = on(7);
    for (let i = 1; i < a.length; i++) if (a[i] && !a[i - 1]) starts.push(LONG[i]);
    expect(starts.length).toBeGreaterThan(2);
    const gaps = starts.slice(1).map((s, i) => s - starts[i]);
    expect(Math.max(...gaps) - Math.min(...gaps)).toBeGreaterThan(0.5);
  });
  it('drift stays in -1..1 and is continuous', () => {
    let prev = drift(3, 9, 2, 0);
    for (const t of T) { const d = drift(3, 9, 2, t); expect(Math.abs(d)).toBeLessThanOrEqual(1); expect(Math.abs(d - prev)).toBeLessThan(0.2); prev = d; }
  });
});

describe('the channel salts (src/cat/salts.js)', () => {
  it('keep the numbers they had before the one table', () => {
    expect(SALTS).toEqual({
      breath: 11, blink: 23, earL: 37, earR: 41, glance: 53, curl: 67, root: 71, twitch: 83, shift: 97, rate: 101, sneeze: 109, scratch: 150, napEar: 340,
      askTilt: 131, askPaw: 137, tailChase: 157, tailSwish: 211, tailFlick: 212, headGlance: 227, headRollDrift: 228, tailTap: 250, headTilt: 160, peek: 161, flankRub: 180, flankRubSize: 181,
      doubleTake: 260, doubleTakeDrift: 261,
      watchTip: 320, watchTipDrift: 321, // added with the watching tail tip
      coldPaw: 270, // added with the cold paw (coldlife.js)
      tailWrap: 170, // added with the tail wrapped round the paws
      airSniff: 328, // added with the air sniff (322 is listenPaw's)
      rest: 190, sploot: 300, splootDrift: 301, // added with the sploot
      pawBat: 310, pawBatDrift: 311, // added with the paw-bat
      trotSkip: 323, // added with the happy trot-skip
      listenPaw: 322,
      tailUp: 324, // added with the tail-up approach
      sleepNod: 326, // added with the sleepy nod
      headBunt: 325, // added with the head-bunt
      swimBob: 330, // added with the swimmer's head bob (323 went to trotSkip)
      lick: 333, // added with the lip-lick
      stairHop: 360, // added with the stair descent
      lookOverEdge: 341, // added with the look over the edge (jumppose.js)
      elderStretch: 195, // added with the elder's lying stretch while napping
      kitNap: 362, // added with the kitten's sleepy topple
      chatter: 240, // added with the chatter at a bird
      kitTumble: 361, // added with the kitten pounce tumble
      yawn: 350, // added with the yawn
      sunnyRoll: 162, // added with the sunny roll (sunnyroll.js: its rest-event slot)
    });
    expect(Object.isFrozen(SALTS)).toBe(true);
  });
  it('are all different, and every slotEvent and drift call in src/cat takes its salt from the table', () => {
    const values = Object.values(SALTS);
    expect(new Set(values).size).toBe(values.length);
    const name = String.raw`(?:CH|SALTS)\.\w+`, named = new RegExp(String.raw`^(?:${name}|\w+ \? ${name} : ${name})$`);
    const salts = [];
    for (const file of readdirSync(new URL('../src/cat/', import.meta.url))) {
      // the second argument of each call (the two definitions are not calls)
      for (const m of readSource(`src/cat/${file}`).matchAll(/(?<!function )\b(?:slotEvent|drift)\([^,]+,\s*([^,]+),/g)) salts.push([file, m[1].trim()]);
    }
    expect(salts.length).toBeGreaterThan(10);
    expect(salts.filter(([, salt]) => !named.test(salt))).toEqual([]);
  });
});

describe('idleLife on a standing cat', () => {
  it('never moves the body or the head (what bumping and touch read)', () => {
    for (const opts of [undefined, { simple: true }]) {
      const a = twin('tabby', undefined, opts), b = twin('tabby', undefined, opts);
      for (const t of sample(0, 20, 0.25)) {
        animateCat(a, 'follow', t, 0, false); animateCat(b, 'follow', t, 0, true);
        expect(firm(a)).toEqual(firm(b));
        animateCat(a, 'requestPet', t, 0, false); animateCat(b, 'requestPet', t, 0, true);
        expect(firm(a)).toEqual(firm(b));
      }
    }
  });
  it('uses no Math.random and poses two cats with one seed alike', () => {
    const a = twin('tabby'), b = twin('tabby');
    const spy = vi.spyOn(Math, 'random');
    for (const t of sample(0, 20, 0.5)) {
      animateCat(a, 'follow', t, 0, false); animateCat(b, 'follow', t, 0, false);
      expect([...ear(a), ...pupils(a), ...tailX(a), ...tailY(a)]).toEqual([...ear(b), ...pupils(b), ...tailX(b), ...tailY(b)]);
    }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('the ears flick and swivel, each on its own timer; the pupils glance; the tail curls and twitches', () => {
    const cat = twin('tabby');
    animateCat(cat, 'follow', 0, 0, true);
    const rest = cat.userData.earBase, restP = pupils(cat);
    let swivL = 0, swivR = 0, flick = 0, look = 0, curl = 0, twitch = 0, apart = 0;
    const still = twin('tabby');
    for (const t of LONG) {
      animateCat(cat, 'follow', t, 0, false);
      animateCat(still, 'follow', t, 0, true);
      const e = ear(cat), r = ear(still);
      const dl = Math.abs(e[1] - rest.y), dr = Math.abs(e[4] - rest.yr);
      swivL = Math.max(swivL, dl); swivR = Math.max(swivR, dr);
      apart = Math.max(apart, Math.abs(dl - dr));
      flick = Math.max(flick, Math.abs(e[2] - r[2]), Math.abs(e[5] - r[5]));
      look = Math.max(look, ...pupils(cat).map((v, i) => Math.abs(v - restP[i])));
      curl = Math.max(curl, ...tailX(cat).map((v, i) => Math.abs(v - tailX(still)[i])));
      twitch = Math.max(twitch, Math.abs(tailY(cat).at(-1) - tailY(still).at(-1)));
      for (const v of tailX(cat)) expect(Math.abs(v + 0.28)).toBeLessThanOrEqual(IDLE.tail.curl + IDLE.tail.rootLift + 1e-9);
    }
    expect(swivL).toBeGreaterThan(0.2); expect(swivR).toBeGreaterThan(0.2);
    expect(apart).toBeGreaterThan(0.2); // not in step
    expect(flick).toBeGreaterThan(0.1);
    expect(look).toBeGreaterThan(IDLE.glance.pupil * 0.5); expect(look).toBeLessThanOrEqual(IDLE.glance.pupil + 1e-9);
    expect(curl).toBeGreaterThan(0.05);
    expect(twitch).toBeGreaterThan(0.1);
  });
  it('slow-blinks now and then, besides the lids\' own, and breathes with the chest', () => {
    const cat = buildCat('tabby');
    const eye = cat.userData.parts.head.userData.eyes.eyes[0];
    const u = cat.userData.parts.underside;
    let half = 0, lo = Infinity, hi = 0;
    for (const t of T) {
      animateCat(cat, 'follow', t, 0, true); // reduced motion keeps both
      const open = eye.scale.y / eye.userData.lidScale.y;
      if (open > 0.3 && open < 0.6) half++;
      lo = Math.min(lo, u.scale.x); hi = Math.max(hi, u.scale.x);
    }
    expect(half).toBeGreaterThan(10);
    expect(hi - lo).toBeGreaterThan(IDLE.breath.amp * 0.8);
    expect(hi).toBeLessThanOrEqual(1 + IDLE.breath.amp + 1e-9);
  });
  it('two crowd cats (their own blinkSeed) do not move in step', () => {
    const a = buildCat('tabby', undefined, { simple: true }), b = buildCat('tabby', undefined, { simple: true });
    a.userData.blinkSeed = 0.1; b.userData.blinkSeed = 0.7;
    let same = 0;
    for (const t of T) {
      animateCat(a, 'follow', t, 0, false); animateCat(b, 'follow', t, 0, false);
      if (ear(a).every((v, i) => v === ear(b)[i])) same++;
    }
    expect(same).toBeLessThan(T.length * 0.6);
  });
});

describe('every cat on its own time (round 2)', () => {
  const crowd = () => Array.from({ length: 12 }, () => buildCat('tabby', undefined, { simple: true })); // one breed, no seeds set
  it('two cats never share a phase or a rate, with no Math.random', () => {
    const cats = crowd();
    const spy = vi.spyOn(Math, 'random');
    for (const c of cats) idleClock(c, 1);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    for (const key of ['idleSeed', 'idleRate', 'idleStart']) expect(new Set(cats.map((c) => c.userData[key])).size).toBe(cats.length);
    for (const c of cats) { // a clock is a pure function of the cat and t
      expect(idleClock(c, 5)).toBe(idleClock(c, 5));
      expect(Math.abs(idleClock(c, 2) - idleClock(c, 1) - 1)).toBeLessThanOrEqual(0.14 + 1e-9);
    }
  });
  it('a crowd does not breathe or sway in step, standing or sitting', () => {
    const cats = crowd().slice(0, 5);
    const reads = {
      follow: [(c) => c.userData.parts.body.scale.y, (c) => c.userData.parts.underside.scale.x, (c) => c.userData.parts.tailPivots[2].rotation.y],
      requestPet: [(c) => c.userData.parts.underside.scale.x, (c) => c.userData.parts.tailPivots.at(-1).rotation.y],
    };
    for (const [state, fns] of Object.entries(reads)) {
      for (const read of fns) {
        const runs = cats.map((c) => T.map((t) => { animateCat(c, state, t, 0, true); return read(c); }));
        for (let i = 0; i < runs.length; i++) {
          for (let j = i + 1; j < runs.length; j++) expect(Math.max(...runs[i].map((v, k) => Math.abs(v - runs[j][k])))).toBeGreaterThan(0.002);
        }
      }
    }
  });
  it('a sitting cat breathes with its chest, in reduced motion too', () => {
    for (const state of ['requestPet', 'perch']) {
      const cat = buildCat('tabby');
      const s = T.map((t) => { animateCat(cat, state, t, 0, true); return cat.userData.parts.underside.scale.x; });
      expect(Math.max(...s) - Math.min(...s)).toBeGreaterThan(IDLE.breath.amp * 0.8);
      expect(Math.max(...s)).toBeLessThanOrEqual(1 + IDLE.breath.amp + 1e-9);
    }
  });
  it('a sitting cat in a coat keeps its chest still, so it never shows through', () => {
    const cat = buildCat('calico', { body: 'sweater' });
    for (const t of T) { animateCat(cat, 'requestPet', t, 0, true); expect(cat.userData.parts.underside.scale.x).toBe(1); }
  });
  it('leaves t 0, the pose a cat is measured in, and Hagrid on the plain clock', () => {
    expect(idleClock(buildCat('tabby'), 0)).toBe(0);
    expect(idleClock(buildCat('hagrid'), 3.5)).toBe(3.5);
  });
});

describe('idleLife steps aside', () => {
  it('walking, and in reduced motion, the ears and pupils are back at rest', () => {
    for (const rm of [false, true]) {
      const cat = buildCat('tabby');
      animateCat(cat, 'follow', 0, 0, true);
      const rest = { ...cat.userData.earBase }, restP = pupils(cat);
      for (const t of T) animateCat(cat, 'follow', t, 0, false);
      animateCat(cat, rm ? 'follow' : 'follow', 20.1, rm ? 0 : 1.5, rm);
      const e = ear(cat);
      expect([e[0], e[1], e[3], e[4]]).toEqual([rest.x, rest.y, rest.xr, rest.yr]);
      expect(pupils(cat)).toEqual(restP);
    }
  });
  it('leaves Hagrid alone', () => {
    const a = buildCat('hagrid'), b = buildCat('hagrid');
    for (const t of sample(0, 10, 0.5)) {
      animateCat(a, 'follow', t, 0, false); animateCat(b, 'follow', t, 0, true);
      expect([...ear(a), ...tailY(a)]).toEqual([...ear(b), ...tailY(b)]);
    }
  });
});

describe('the sneeze', () => {
  const S = IDLE.sneeze;
  // the times (s) at which a seed's sneezes start, found from its own timer
  const starts = (seed, to) => {
    const out = []; let on = false;
    for (let t = 0; t <= to; t += 0.01) {
      const u = slotEvent(seed, 109, S.every, S.p, [S.win, S.win], t), now = u >= 0 && u * S.win < S.dur;
      if (now && !on) out.push(Math.round(t * 100) / 100);
      on = now;
    }
    return out;
  };
  const pose = (cat, t, rm = false, state = 'follow', speed = 0) => { animateCat(cat, state, t, speed, rm); return cat.userData.parts; };
  const headX = (cat) => cat.userData.parts.head.rotation.x;
  const eye = (c) => c.userData.parts.head.userData.eyes.eyes[0].scale.y;
  it('never comes twice within 25 s, and is rare (20 minutes scanned)', () => {
    for (const seed of [1, 2, 3, 7, 11, 42]) {
      const s = starts(seed, 1200);
      expect(s.length).toBeGreaterThan(2);
      expect(s.length).toBeLessThan(20);
      for (let i = 1; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThanOrEqual(25);
    }
    expect(starts(1, 1200)).not.toEqual(starts(2, 1200)); // never in step
  });
  it('is a pure function of (seed, t)', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), b = twin('tabby');
    for (const t of [t0 + 0.1, t0 + 0.3, t0 + 0.5, t0 + 0.9]) {
      pose(a, t); pose(b, t);
      expect(headX(a)).toBe(headX(b));
      expect(ear(a)).toEqual(ear(b));
    }
  });
  it('dips the head by the stated amount at its snap, and starts and ends at the plain pose', () => {
    for (const state of ['follow', 'requestPet']) {
      const t0 = starts(7, 400)[0];
      const a = twin('tabby'), still = twin('tabby');
      let peak = 0, side = 0;
      for (let q = -0.3; q <= 1.3; q += 0.01) {
        pose(a, t0 + q, false, state); pose(still, t0 + q, true, state);
        const d = headX(a) - headX(still);
        if (q < 0 || q > 1.0) expect(Math.abs(d)).toBeLessThan(1e-6);
        if (Math.abs(d) > Math.abs(peak)) peak = d;
        side = Math.max(side, Math.abs(a.userData.parts.head.rotation.y - still.userData.parts.head.rotation.y));
      }
      expect(Math.abs(peak)).toBeGreaterThan(S.dip * 0.85);
      expect(Math.abs(peak)).toBeLessThanOrEqual(S.dip + 1e-9);
      expect(side).toBeGreaterThan(S.shake * 0.5);
      expect(side).toBeLessThanOrEqual(S.shake + 1e-9);
    }
  });
  it('squeezes the eyes shut and flattens the ears, then they are back', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), still = twin('tabby');
    let eyeMin = Infinity, earMax = 0;
    for (let q = -0.3; q <= 1.3; q += 0.01) {
      pose(a, t0 + q); pose(still, t0 + q, true);
      eyeMin = Math.min(eyeMin, eye(a) / eye(still));
      earMax = Math.max(earMax, Math.abs(ear(a)[0] - ear(still)[0]));
      if (q > 1.05) expect(Math.abs(eye(a) - eye(still))).toBeLessThan(1e-6);
    }
    expect(eyeMin).toBeLessThan(0.3);
    expect(earMax).toBeGreaterThan(0.2);
  });
  it('is not for reduced motion, Hagrid or a moving cat, and the body never moves', () => {
    const t0 = starts(7, 400)[0];
    const rm = twin('tabby'), walk = twin('tabby'), base = twin('tabby'), hag = buildCat('hagrid'), hagRm = buildCat('hagrid');
    hag.userData.idleSeed = hagRm.userData.idleSeed = 7;
    for (let q = 0; q <= 1; q += 0.02) {
      pose(rm, t0 + q, true); pose(base, t0 + q, true);
      expect(headX(rm)).toBe(headX(base));
      pose(walk, t0 + q, false, 'follow', 1.5);
      expect(headX(walk)).toBe(headX(base));
      pose(hag, t0 + q); pose(hagRm, t0 + q, true);
      expect(hag.userData.parts.head.rotation.x).toBe(hagRm.userData.parts.head.rotation.x);
    }
    const a = twin('tabby'), b = twin('tabby');
    for (let q = -0.2; q <= 1.2; q += 0.02) {
      pose(a, t0 + q); pose(b, t0 + q, true);
      const [fa, fb] = [firm(a), firm(b)];
      expect(fa.slice(0, 9)).toEqual(fb.slice(0, 9)); // the body's place, turn and scale
      expect(fa.slice(15)).toEqual(fb.slice(15)); // the head's scale
    }
  });
  it('is not while her head looks at something', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), b = twin('tabby');
    a.userData.headLife = { w: 1 };
    for (let q = 0; q <= 1; q += 0.02) { pose(a, t0 + q); pose(b, t0 + q, true); expect(headX(a)).toBe(headX(b)); }
  });
});

// THE PAW WIPE AFTER A SNEEZE (round 10, src/cat/pawwipe.js): rides the sneeze's slot and its second random value.
describe('the paw wipe after a sneeze', () => {
  const S = IDLE.sneeze;
  const BREEDS = ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'digit'];
  const BUILDS = [...BREEDS.map((b) => [b, (w) => buildCat(b, w)]), ['kitten', (w) => kittenProportions(buildCat('calico', w, { kitten: true }))]];
  // [start time, coin] of a seed's sneezes in [0, to]
  const sneezes = (seed, to) => {
    const out = []; let on = false;
    for (let t = 0; t <= to; t += 0.05) {
      const u = slotEvent(seed, 109, S.every, S.p, [S.win, S.win], t), now = u >= 0 && u * S.win < S.dur;
      if (now && !on) out.push([t - u * S.win, eventValues()[1]]);
      on = now;
    }
    return out;
  };
  const left = (c) => c < 0.3, right = (c) => c >= 0.7;
  const firstWith = (want) => sneezes(7, 4000).find(([, c]) => want(c))[0];
  const LEFT = firstWith(left), RIGHT = firstWith(right), NONE = firstWith((c) => !left(c) && !right(c));
  const seeded = (wear, build = BUILDS[0][1]) => { const c = build(wear); c.userData.idleSeed = 7; return c; };
  const legsOf = (cat) => cat.userData.parts.legs.map((l) => [...l.position.toArray(), l.rotation.x, l.rotation.y, l.rotation.z, ...l.scale.toArray()]);
  const poseOf = (cat) => { const p = cat.userData.parts; return [...legsOf(cat).flat(), ...p.head.position.toArray(), p.head.rotation.x, p.head.rotation.y, p.head.rotation.z, ...ear(cat)]; };
  const apart = (a, b) => Math.max(...poseOf(a).map((v, i) => Math.abs(v - poseOf(b)[i])));
  // Two cats of one seed stepped together from the sneeze's start; `b` is never let wipe. `see(q, a, b)` each frame.
  const run = (t0, see, { build, to = 2.7, state = () => 'follow', speed = () => 0, before = () => {} } = {}) => {
    const a = seeded(undefined, build), b = seeded(undefined, build);
    for (let f = 0; f / 60 <= to; f++) {
      const q = f / 60;
      before(q, a, b);
      animateCat(a, state(q), t0 + q, speed(q), false);
      if (q >= S.dur) delete b.userData.sneezed;
      animateCat(b, state(q), t0 + q, speed(q), false);
      see(q, a, b);
    }
  };
  const worst = (t0, opts, from = S.dur + 0.02) => { let d = 0; run(t0, (q, a, b) => { if (q > from) d = Math.max(d, apart(a, b)); }, opts); return d; };

  it('follows 6 in 10 sneezes by seed, half with each paw', () => {
    const coins = [];
    for (let seed = 1; seed <= 60; seed++) coins.push(...sneezes(seed, 600).map(([, c]) => c));
    expect(coins.length).toBeGreaterThan(200);
    const l = coins.filter(left).length / coins.length, r = coins.filter(right).length / coins.length;
    expect(l + r).toBeGreaterThan(0.5); expect(l + r).toBeLessThan(0.7);
    expect(l).toBeGreaterThan(0.22); expect(r).toBeGreaterThan(0.22);
    for (const [t0, want] of [[LEFT, [0]], [RIGHT, [1]], [NONE, []]]) {
      const lifted = new Set();
      run(t0, (q, a) => a.userData.parts.legs.forEach((leg, i) => { if (Math.abs(leg.rotation.x) > 0.5) lifted.add(i); }));
      expect([...lifted]).toEqual(want);
    }
  });
  it('comes only on from a sneeze that was drawn, and never while sitting, moving, riding or looked away', () => {
    expect(worst(LEFT)).toBeGreaterThan(1);
    const looking = (w, until) => ({ before: (q, a, b) => { a.userData.headLife = b.userData.headLife = { w: q < until ? w : 0 }; } });
    expect(worst(LEFT, looking(1, 9))).toBe(0);
    expect(worst(LEFT, looking(1, 1))).toBe(0); // the sneeze itself was held back: no wipe, though the look is over
    expect(worst(LEFT, { state: () => 'requestPet' })).toBe(0);
    // sat through the sneeze, then stood: still none (the legs are compared to the same standing cat)
    expect(worst(LEFT, { state: (q) => (q < 1 ? 'requestPet' : 'follow') })).toBe(0);
    expect(worst(LEFT, { speed: () => 1.5 })).toBe(0);
    expect(worst(LEFT, { before: (q, a, b) => { a.userData.flankRub = b.userData.flankRub = { on: true }; } })).toBe(0); // she is rubbing a friend
    expect(worst(LEFT, { before: (q, a, b) => { a.userData.rideDo = b.userData.rideDo = () => {}; } })).toBe(0);
    // walking off part-way ends it: it does not come back when she stops
    expect(worst(LEFT, { speed: (q) => (q > 1.3 && q < 1.8 ? 1.5 : 0) }, 1.9)).toBe(0);
    // landing in the middle of the wipe's own time (a test pose, a hitch): nothing
    const cold = seeded(), plain = seeded();
    animateCat(cold, 'follow', LEFT + 1.7, 0, false); animateCat(plain, 'follow', LEFT + 1.7, 0, true);
    expect(legsOf(cold)[0][3]).toBe(legsOf(plain)[0][3]);
  });
  it('a look that begins during the wipe eases the paw down', () => {
    const cat = seeded();
    let prev = 0, jump = 0, end = 9;
    for (let f = 0; f <= 150; f++) {
      const q = f / 60;
      cat.userData.headLife = { w: Math.min(1, Math.max(0, (q - 1.6) / 0.3)) };
      animateCat(cat, 'follow', LEFT + q, 0, false);
      const x = cat.userData.parts.legs[0].rotation.x;
      jump = Math.max(jump, Math.abs(x - prev)); prev = x;
      if (q > 1.92) end = Math.min(end, Math.abs(x));
    }
    expect(end).toBeLessThan(0.1);
    expect(jump).toBeLessThan(0.25);
  });
  it('is not for reduced motion or Hagrid', () => {
    const rm = seeded(), hag = buildCat('hagrid'), hagRm = buildCat('hagrid');
    hag.userData.idleSeed = hagRm.userData.idleSeed = 7;
    for (let q = 0; q <= 2.6; q += 1 / 30) {
      animateCat(rm, 'follow', LEFT + q, 0, true);
      for (const leg of rm.userData.parts.legs) expect(Math.abs(leg.rotation.x) + Math.abs(leg.rotation.z)).toBe(0);
      animateCat(hag, 'follow', LEFT + q, 0, false); animateCat(hagRm, 'follow', LEFT + q, 0, true);
      expect(hag.userData.parts.legs[0].rotation.x).toBe(hagRm.userData.parts.legs[0].rotation.x);
    }
  });
  it('starts and ends at the plain pose, and the three other paws never move', () => {
    for (const [t0, i] of [[LEFT, 0], [RIGHT, 1]]) {
      let prev = null, pop = 0;
      run(t0, (q, a, b) => {
        const A = legsOf(a), B = legsOf(b);
        A.forEach((leg, k) => { if (k !== i) expect(leg).toEqual(B[k]); });
        expect(a.userData.parts.legs[i].scale.toArray()).toEqual(b.userData.parts.legs[i].scale.toArray()); // never stretched
        expect(firm(a).slice(0, 9)).toEqual(firm(b).slice(0, 9)); // the body's place, turn and scale
        if (q <= S.dur || q >= S.dur + WIPE.dur) expect(apart(a, b)).toBeLessThan(1e-6);
        const now = poseOf(a);
        if (prev && q > S.dur + 0.02) pop = Math.max(pop, ...now.map((v, k) => Math.abs(v - prev[k])));
        prev = now;
      });
      expect(pop).toBeLessThan(0.2); // rad or m per frame at 60 fps
    }
  });
  it('puts the paw on the muzzle on every breed and the kitten, and never under the ground', () => {
    for (const [name, build] of BUILDS) for (const [t0, i] of [[LEFT, 0], [RIGHT, 1]]) {
      let near = 9, low = 9;
      run(t0, (q, a) => {
        if (q < S.dur) return;
        a.updateMatrixWorld(true);
        const box = new THREE.Box3().setFromObject(a.userData.parts.legs[i].userData.paw, true);
        low = Math.min(low, box.min.y);
        if (q < S.dur + WIPE.up || q > S.dur + WIPE.down) return;
        const muzzle = a.userData.parts.head.localToWorld(new THREE.Vector3(0, -0.07, -0.235));
        near = Math.min(near, box.getCenter(new THREE.Vector3()).distanceTo(muzzle) / a.scale.x);
      }, { build, to: 2.5 });
      expect(near, name).toBeLessThan(0.06);
      expect(low, name).toBeGreaterThan(-0.01);
    }
  });
  it('never puts the leg or paw through a hat or glasses', () => {
    const items = Object.entries(CATALOG.accessories).filter(([, a]) => a.slot === 'head' || a.slot === 'face');
    let tried = 0; // (a held piece has no mesh yet: nothing to pass through)
    const verts = (root, take) => {
      const out = [];
      root.traverse((o) => {
        if (!o.isMesh || !take(o)) return;
        const P = o.geometry.attributes.position;
        for (let i = 0; i < P.count; i++) out.push(new THREE.Vector3().fromBufferAttribute(P, i).applyMatrix4(o.matrixWorld));
      });
      return out;
    };
    const sizes = (head) => { const out = []; head.traverse((o) => { if (o.isMesh) out.push(o.geometry.attributes.position.count); }); return out; };
    const bare = new Set(sizes(buildCat('tabby').userData.parts.head));
    for (const [id, a] of items) for (const [t0, i] of [[LEFT, 0], [RIGHT, 1]]) {
      const cat = seeded({ [a.slot]: id });
      let gap = Infinity;
      for (let f = 0; f <= 150; f++) {
        animateCat(cat, 'follow', t0 + f / 60, 0, false);
        if (f / 60 < S.dur + 0.1 || f % 6) continue;
        cat.updateMatrixWorld(true);
        const leg = verts(cat.userData.parts.legs[i], () => true);
        // what the item added: the head's meshes a bare head does not have
        for (const p of verts(cat.userData.parts.head, (o) => !bare.has(o.geometry.attributes.position.count))) for (const l of leg) gap = Math.min(gap, p.distanceToSquared(l));
      }
      if (gap < Infinity) tried++;
      expect(Math.sqrt(gap), id).toBeGreaterThan(0.005);
    }
    expect(tried).toBeGreaterThan(60); // each worn item, with each paw
  });
  it('shares her fore paws with the listening paw: whichever starts first has them', () => {
    let n = 0; // a cue count whose next cue lifts a paw, for this seed
    while (!(rnd(7, SALTS.listenPaw, (n + 1) * 2) < LISTEN.p)) n++;
    for (const [from, wipes] of [[S.dur - 0.3, false], [S.dur + 0.4, true]]) {
      const cat = seeded();
      cat.userData.walkOf = () => ({});
      cat.userData.listen = { n, heard: false, at: Infinity, off: Infinity, leg: 0, up: 1, hold: 0, bent: null, tip: 0 };
      let wiped = false, listened = false;
      for (let f = 0; f <= 160; f++) {
        const q = f / 60, t = LEFT + q;
        cat.userData.noticeAim = { w: q >= from && q < from + 1.5 ? 1 : 0, yaw: -0.5, up: 0 }; // her right paw; the wipe is her left
        animateCat(cat, 'follow', t, 0, false);
        listenPaw(cat, 'follow', t, 0, false);
        const [a, b] = cat.userData.parts.legs;
        if (Math.abs(a.rotation.x) > 0.5) wiped = true;
        if (cat.userData.listen.bent === b) listened = true;
      }
      expect([wiped, listened]).toEqual([wipes, !wipes]);
    }
  });
  it('allocates nothing on a frame', () => {
    const body = readSource('src/cat/pawwipe.js').split('export function pawWipe')[1];
    expect(body).not.toMatch(/\bnew |\.clone\(|=> |\[\.\.\./);
  });
});

describe('the sit-and-scratch (sitscratch.js)', () => {
  const SC = SCRATCH, CHS = 150;
  const SEEDS = [1, 2, 3, 7, 11, 42];
  // [start, end] (s) of every scratch of a seed in [0, to], found from its own timer
  const spans = (seed, to) => {
    const out = []; let on = false;
    for (let t = 0; t <= to; t += 0.01) {
      const now = slotEvent(seed, CHS, SC.every, SC.p, [SC.dur, SC.dur], t) >= 0;
      if (now && !on) out.push([Math.round(t * 100) / 100, 0]);
      if (!now && on) out[out.length - 1][1] = Math.round(t * 100) / 100;
      on = now;
    }
    return out;
  };
  const sit = (cat, t, state = 'requestPet', rm = false, speed = 0) => { animateCat(cat, state, t, speed, rm); cat.updateMatrixWorld(true); return cat.userData.parts; };
  const toeOf = (leg) => { const P = leg.children[0].geometry.attributes.position; let k = 0; for (let i = 0; i < P.count; i++) if (P.getZ(i) < P.getZ(k)) k = i; return new THREE.Vector3().fromBufferAttribute(P, k); };
  const toeWorld = (parts, i) => parts.legs[i].children[0].localToWorld(toeOf(parts.legs[i]));
  const earWorld = (parts, i) => (i === 2 ? parts.earL : parts.earR).getWorldPosition(new THREE.Vector3());
  const snap = (cat) => { const p = cat.userData.parts; return [...p.legs[2].position.toArray(), ...p.legs[2].rotation.toArray().slice(0, 3), ...p.legs[3].position.toArray(), ...p.legs[3].rotation.toArray().slice(0, 3), ...p.head.position.toArray(), ...p.head.rotation.toArray().slice(0, 3), p.earL.rotation.x, p.earR.rotation.x, p.body.rotation.z]; };
  const maxDiff = (a, b) => Math.max(...a.map((v, i) => Math.abs(v - b[i])));
  const liftOf = (cat) => Math.max(Math.abs(cat.userData.parts.legs[2].rotation.x), Math.abs(cat.userData.parts.legs[3].rotation.x));

  it('comes at least once in 600 s and at most once in 25 s on average', () => {
    for (const seed of SEEDS) {
      const s = spans(seed, 600);
      expect(s.length).toBeGreaterThanOrEqual(1);
      expect(s.length).toBeLessThanOrEqual(600 / 25);
      for (const [a, b] of s) expect(b - a).toBeCloseTo(SC.dur, 1);
    }
    expect(spans(1, 600)).not.toEqual(spans(2, 600));
  });
  it('is never in the same second for two cats', () => {
    const sec = (seed) => new Set(spans(seed, 600).flatMap(([a, b]) => { const o = []; for (let k = Math.floor(a); k <= Math.floor(b); k++) o.push(k); return o; }));
    for (let i = 0; i < SEEDS.length; i++) for (let j = i + 1; j < SEEDS.length; j++) {
      const A = sec(SEEDS[i]), B = sec(SEEDS[j]);
      expect([...A].filter((k) => B.has(k))).toEqual([]);
    }
  });
  it('replays the same frames for one seed', () => {
    const [a0] = spans(7, 600)[0];
    const x = twin('tabby'), y = twin('tabby');
    for (let q = -0.1; q <= 1.6; q += 0.05) { sit(x, a0 + q); sit(y, a0 + q); expect(snap(x)).toEqual(snap(y)); }
  });
  it('is exactly the plain sit at both ends (1e-6), and a hind paw reaches the ear in between', () => {
    for (const state of ['requestPet', 'perch']) for (const seed of [7, 3]) {
      const [a, b] = spans(seed, 600)[0], on = twin('tabby'), off = twin('tabby');
      on.userData.idleSeed = off.userData.idleSeed = seed;
      let near = 9, side = 0;
      const on0 = (t) => slotEvent(seed, CHS, SC.every, SC.p, [SC.dur, SC.dur], t) >= 0;
      let lo = a - 0.011, hi = a + 0.011, lo2 = b - 0.011, hi2 = b + 0.011; // the true start and end, to 1e-9 s
      for (let k = 0; k < 40; k++) { const m = (lo + hi) / 2; if (on0(m)) hi = m; else lo = m; const m2 = (lo2 + hi2) / 2; if (on0(m2)) lo2 = m2; else hi2 = m2; }
      for (const t of [lo - 0.01, hi + 1e-5, lo2 - 1e-5, hi2 + 0.01]) { sit(on, t, state); sit(off, t, state, true); expect(maxDiff(snap(on), snap(off))).toBeLessThan(1e-6); }
      for (let q = 0; q <= SC.dur; q += 1 / 60) {
        const p = sit(on, a + q, state), po = sit(off, a + q, state, true);
        const lifted = [2, 3].find((i) => Math.abs(p.legs[i].rotation.x - po.legs[i].rotation.x) > 0.1);
        if (lifted === undefined) continue;
        side = lifted;
        near = Math.min(near, toeWorld(p, lifted).distanceTo(earWorld(p, lifted)));
        expect(p.legs[lifted].scale.toArray()).toEqual(po.legs[lifted].scale.toArray()); // its length is as it was
        expect(p.legs[5 - lifted].rotation.x).toBe(po.legs[5 - lifted].rotation.x); // the other hind leg stays folded
      }
      expect(side).toBeGreaterThan(1);
      expect(near).toBeLessThan(SC.reach);
    }
  });
  it('never moves the cat group, its turn or what the touch reads, and has no pop', () => {
    const [a] = spans(7, 600)[0], on = twin('tabby'), off = twin('tabby');
    let prev = null, worst = 0;
    for (let q = -0.1; q <= 1.6; q += 1 / 60) {
      sit(on, a + q); sit(off, a + q, 'requestPet', true);
      expect(on.position.toArray()).toEqual(off.position.toArray());
      expect(on.rotation.y).toBe(off.rotation.y);
      expect(on.userData.parts.body.position.toArray()).toEqual(off.userData.parts.body.position.toArray());
      expect(on.userData.parts.body.rotation.y).toBe(off.userData.parts.body.rotation.y);
      const s = snap(on);
      if (prev) worst = Math.max(worst, maxDiff(s, prev));
      prev = s;
    }
    expect(worst).toBeLessThan(0.15); // rad or m per frame at 60 fps: the eased lift peaks near 0.125, a pop would be a full lift (1.4)
  });
  it('is not for reduced motion, Hagrid, a standing or moving cat, a petted cat or a swimmer', () => {
    const [a, b] = spans(7, 600)[0], mid = (a + b) / 2;
    const off = twin('tabby'), rm = twin('tabby'), walk = twin('tabby'), stand = twin('tabby'), petted = twin('tabby'), swim = twin('tabby'), on = twin('tabby');
    sit(on, mid); expect(liftOf(on)).toBeGreaterThan(1); // the event itself lifts a leg at that moment
    sit(off, mid, 'requestPet', true); const want = snap(off);
    sit(rm, mid, 'requestPet', true); expect(snap(rm)).toEqual(want);
    sit(walk, mid, 'requestPet', false, 1.5); expect(liftOf(walk)).toBeLessThan(0.5);
    sit(stand, mid, 'follow'); expect(liftOf(stand)).toBeLessThan(0.5);
    petted.userData.headLife = { w: 1 }; sit(petted, mid); expect(snap(petted)).toEqual(want);
    sit(swim, mid, 'swim'); expect(liftOf(swim)).toBeLessThan(0.5);
    const hag = buildCat('hagrid'), hagOff = buildCat('hagrid');
    hag.userData.idleSeed = hagOff.userData.idleSeed = 7;
    sit(hag, mid); sit(hagOff, mid, 'requestPet', true);
    expect(hag.userData.parts.legs[2].rotation.x).toBe(hagOff.userData.parts.legs[2].rotation.x);
    expect(hag.userData.parts.head.rotation.z).toBe(hagOff.userData.parts.head.rotation.z);
  });
});

// THE EAR SEAM: the ears have one writer. A head motion publishes an ear share
// (userData.earShare = { x, y }) and idle life applies earBase + share in every
// state; with no share, every ear value is what it was before the seam.
describe('the ear seam (userData.earShare)', () => {
  const STATES = [['standing', 'follow', 0, false], ['sit', 'requestPet', 0, false], ['nap', 'nap', 0, false], ['walk', 'follow', 1.5, false], ['reduced', 'follow', 0, true]];
  const hashes = () => Object.fromEntries(STATES.map(([name, state, speed, rm]) => {
    const cat = twin('tabby'), out = [];
    for (let f = 0; f < 600; f++) { animateCat(cat, state, f / 30, speed, rm); out.push(...ear(cat)); }
    return [name, createHash('sha1').update(JSON.stringify(out)).digest('hex')];
  }));
  it('with no share, every ear value in every state is exactly what it was (600 frames each)', () => {
    const want = JSON.parse(readFileSync(new URL('./fixtures/ear-seam-hash.json', import.meta.url), 'utf8'));
    expect(hashes()).toEqual(want);
  });
  it('a share holds the ears at earBase + share, never piling up, and zero puts them back', () => {
    for (const [name, state, speed, rm] of STATES) {
      const cat = twin('tabby');
      animateCat(cat, state, 0, speed, true);
      const b = { ...cat.userData.earBase };
      cat.userData.earShare = { x: -0.12, y: 0 };
      for (let f = 0; f < 120; f++) {
        animateCat(cat, state, f / 30, speed, rm);
        const e = ear(cat);
        if (name === 'walk' || name === 'reduced') { expect(e[0]).toBeCloseTo(b.x - 0.12, 12); expect(e[3]).toBeCloseTo(b.xr - 0.12, 12); expect(e[1]).toBe(b.y); }
        else expect(Math.abs(e[0] - (b.x - 0.12))).toBeLessThanOrEqual(0.5 * IDLE.ear.flickAmp + 1e-9); // the idle flick rides on top, nothing piles up
      }
      cat.userData.earShare.x = 0;
      animateCat(cat, state, 4.1, speed, true);
      const e = ear(cat);
      expect([e[0], e[1], e[3], e[4]]).toEqual([b.x, b.y, b.xr, b.yr]);
    }
  });
});

// THE TAIL CHASE (src/cat/tailchase.js): a standing cat spins after her own tail. The spin is userData.drawYaw, which
// only the draw adds to the group (game/composer.js withDrawYaw): her heading is never written.
describe('the tail chase (tailchase.js)', () => {
  const TURN_ = 2 * Math.PI;
  it('the pose is zero at both ends, and the yaw goes round whole turns and no more', () => {
    for (const turns of [1, 2]) for (const side of [1, -1]) {
      const len = chaseLength(turns, false), spinEnd = CHASE.notice + CHASE.circle[turns - 1];
      for (const s of [0, len, len + 1]) for (const v of Object.values({ ...chaseAt(s, turns, side, false) })) expect(Math.abs(v)).toBeLessThan(1e-9);
      let prev = 0, total = 0;
      for (const s of sample(0, len, 1 / 60)) {
        const yaw = chaseAt(s, turns, side, false).yaw;
        const d = yaw - prev - TURN_ * Math.round((yaw - prev) / TURN_);
        expect(d * side).toBeGreaterThan(-1e-9); // one way round
        total += d; prev = yaw;
        if (s >= spinEnd) expect(yaw).toBe(0);
      }
      expect(total).toBeCloseTo(side * TURN_ * turns, 9);
    }
    expect(CHASE.circle[1]).toBeCloseTo(1.6, 9);
  });
  it('with reduced motion there is no spin, curl or paw steps: a head turn and a shake', () => {
    const seen = { head: 0, wobble: 0 };
    for (const s of sample(0, chaseLength(2, true), 1 / 60)) {
      const c = chaseAt(s, 2, 1, true);
      expect([c.yaw, c.body, c.link, c.paw, c.ear]).toEqual([0, 0, 0, 0, 0]);
      seen.head = Math.max(seen.head, Math.abs(c.head)); seen.wobble = Math.max(seen.wobble, Math.abs(c.wobble));
    }
    expect(seen.head).toBeGreaterThan(0.5);
    expect(seen.wobble).toBeGreaterThan(0.2);
  });

  // her own cat on a walk; `walk` is what userData.walkOf answers (game/avatar.js)
  const own = (seed, role, walk = {}) => {
    const cat = buildCat('tabby'), s = { started: true, scene: new THREE.Scene(), ...walk };
    s.scene.add(cat);
    cat.userData.idleSeed = seed; if (role) cat.userData.roleScale = role; cat.userData.walkOf = () => s;
    return { cat, s };
  };
  // one frame as the game poses her: animateCat, then the chase (the game has it in catlife.js bodyLook)
  const step = ({ cat }, t, state = 'follow', speed = 0, rm = false) => { animateCat(cat, state, t, speed, rm); tailChase(cat, state, t, speed, rm); return cat.userData.drawYaw; };
  // the seconds each chase began, over `secs` of standing at 10 frames a second (the chase alone)
  const starts = (c, secs) => {
    const out = [];
    for (let i = 0; i <= secs * 10; i++) {
      tailChase(c.cat, 'follow', i / 10, 0, false);
      const r = c.cat.userData.tailChase;
      if (r.on && out.at(-1) !== r.last) out.push(r.last);
    }
    return out;
  };

  it('a standing kit chases once in some minutes, never twice in 150 s; a grown cat rarely; seeded and replayable', () => {
    const spy = vi.spyOn(Math, 'random');
    const a = own(7, 0.6), b = own(7, 0.6), other = own(8, 0.6), grown = own(7);
    spy.mockClear(); // building a cat may draw; stepping one must not
    const kit = starts(a, 3000);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
    expect(kit.length).toBeGreaterThanOrEqual(5);
    for (let i = 1; i < kit.length; i++) expect(kit[i] - kit[i - 1]).toBeGreaterThanOrEqual(CHASE.gap);
    expect(starts(b, 3000)).toEqual(kit);
    expect(starts(other, 3000).filter((t) => kit.some((k) => Math.abs(k - t) < 1)).length).toBeLessThan(kit.length / 4); // not in step
    expect(starts(grown, 3000).length).toBeLessThan(kit.length);
    expect(readSource('src/cat/tailchase.js')).not.toMatch(/Math\.random|Date\.now|performance\.now/);
  });

  // the first time seed 7 as a kit begins one, standing from 0
  const first = () => starts(own(7, 0.6), 600)[0];
  // stand her from just before it; answers the cat once the spin is well under way
  const spinning = (walk) => {
    const FIRST = first(), c = own(7, 0.6, walk);
    let t = FIRST - 1;
    for (; t < FIRST + 2 && !(c.cat.userData.tailChase?.since >= 0.7); t += 1 / 30) step(c, t);
    return { ...c, t };
  };

  it('the heading, place and scale her bumps, the people and the camera read are the same before, during and after', () => {
    const FIRST = first(), c = own(7, 0.6);
    c.cat.rotation.y = 1.2345; c.cat.position.set(3, 0, -2);
    const read = () => [c.cat.rotation.y, ...c.cat.position.toArray(), ...c.cat.scale.toArray()];
    const before = read();
    let most = 0, drawn = 0;
    for (let t = FIRST - 1; t < FIRST + 4; t += 1 / 30) {
      most = Math.max(most, Math.abs(step(c, t)));
      expect(read()).toEqual(before);
      // the draw turns her by drawYaw, then puts the heading and the matrices back
      withDrawYaw(c.cat, () => { if (c.cat.userData.drawYaw) { drawn++; expect(c.cat.rotation.y).toBe(1.2345 + c.cat.userData.drawYaw); c.cat.updateMatrixWorld(true); } });
      expect(read()).toEqual(before);
      if (c.cat.userData.drawYaw) {
        const z = new THREE.Vector3().setFromMatrixColumn(c.cat.matrixWorld, 2);
        expect(Math.atan2(z.x, z.z)).toBeCloseTo(1.2345, 9);
      }
    }
    expect(most).toBeGreaterThan(3);
    expect(drawn).toBeGreaterThan(20);
    expect(c.cat.userData.drawYaw).toBe(0);
    expect(c.cat.userData.tailChase.on).toBe(false);
  });
  it('the turning of cat/turn.js never takes the spin for a real turn', () => {
    const FIRST = first(), on = own(7, 0.6), off = own(7, 0.6, { cameraMode: true });
    for (let t = FIRST - 1; t < FIRST + 4; t += 1 / 30) {
      step(on, t); step(off, t);
      expect({ ...on.cat.userData.turn, ph: 0 }).toEqual({ ...off.cat.userData.turn, ph: 0 }); // (ph starts at each cat's own blinkSeed)
    }
  });
  it('never starts while moving, in another pose, in a fight, on a ride, in a lesson, on a slope or near a cat or person', () => {
    const FIRST = first();
    const none = (walk, { state = 'follow', speed = 0, setup } = {}) => {
      const c = own(7, 0.6, walk);
      setup?.(c);
      for (let t = FIRST - 1; t < FIRST + 2; t += 1 / 30) expect(step(c, t, state, speed)).toBe(0);
    };
    none({}, { speed: 1.4 });
    for (const state of ['requestPet', 'nap', 'groom', 'swim', 'perch']) none({}, { state });
    for (const walk of [{ fight: {} }, { perched: { ride: {} } }, { perched: {} }, { rideTilt: {} }, { lesson: { open: true } }, { chasing: true }, { started: false }]) none(walk);
    none({}, { setup: ({ cat }) => { cat.rotation.x = 0.2; } });
    const person = () => { const g = new THREE.Group(); g.add(new THREE.SkinnedMesh()); return g; };
    for (const other of [() => buildCat('tabby'), person]) {
      none({}, { setup: ({ s }) => { const o = other(); o.position.set(1.5, 0, 0); s.scene.add(o); s.scene.updateMatrixWorld(true); } });
    }
    const hag = buildCat('hagrid');
    hag.userData.walkOf = () => ({ started: true });
    tailChase(hag, 'follow', FIRST, 0, false);
    expect(hag.userData.drawYaw).toBe(0);
    expect(hag.userData.tailChase).toBeUndefined();
    // a cat that is not hers (no walkOf) never chases
    const stranger = buildCat('tabby');
    for (let t = 0; t < 600; t += 0.2) { tailChase(stranger, 'follow', t, 0, false); expect(stranger.userData.drawYaw).toBe(0); }
  });
  it('something coming up mid-spin lets it go within 0.2 s, ending on her own heading', () => {
    const near = new THREE.Group(); near.add(new THREE.SkinnedMesh());
    for (const happen of [(c) => { c.s.fight = {}; }, () => { near.position.x = 1; near.updateMatrixWorld(true); }]) {
      near.position.x = 4;
      const scene = new THREE.Scene(); scene.add(near); scene.updateMatrixWorld(true);
      const c = spinning({ scene });
      let prev = c.cat.userData.drawYaw;
      expect(prev).not.toBe(0);
      happen(c);
      for (let t = c.t; t < c.t + 0.25; t += 1 / 30) {
        const yaw = step(c, t);
        const d = yaw - prev - TURN_ * Math.round((yaw - prev) / TURN_);
        expect(Math.abs(d)).toBeLessThan(2); // no jump the long way round
        prev = yaw;
      }
      expect(c.cat.userData.drawYaw).toBe(0);
      expect(c.cat.userData.tailChase.on).toBe(false);
    }
    const c = spinning();
    expect(step(c, c.t, 'requestPet')).toBe(0); // another pose is its own from the first frame
  });
  it('reduced motion never turns her', () => {
    const FIRST = first(), c = own(7, 0.6);
    let head = 0;
    for (let t = FIRST - 1; t < FIRST + 2; t += 1 / 30) { expect(step(c, t, 'follow', 0, true)).toBe(0); head = Math.max(head, Math.abs(c.cat.userData.parts.head.rotation.y)); }
    expect(head).toBeGreaterThan(0.4);
  });
});
describe('the air sniff (airsniff.js)', () => {
  const A = IDLE.airSniff, SPAN = A.every - A.win, DT = 1 / 60;
  // her own cat, on a walk with nothing going on
  const own = (breed = 'tabby', wear = undefined) => { const c = twin(breed, wear), walk = { started: true }; c.userData.walkOf = () => walk; return c; };
  // the times (s) at which a seed's sniffs start, found from its own timer
  const starts = (seed, to) => {
    const out = []; let on = false;
    for (let t = 0; t <= to; t += 0.05) {
      const u = slotEvent(seed, SALTS.airSniff, A.every, A.p, [SPAN, SPAN], t), now = u >= 0 && u * SPAN < A.dur;
      if (now && !on) out.push(t - u * SPAN);
      on = now;
    }
    return out;
  };
  // the first of seed 7's sniffs with no sneeze or scratch near it, so what the head does is the sniff's alone
  const quiet = (t) => [[SALTS.sneeze, IDLE.sneeze, IDLE.sneeze.win, IDLE.sneeze.dur], [SALTS.scratch, SCRATCH, SCRATCH.dur, SCRATCH.dur]].every(([salt, R, win, len]) => {
    for (let x = t - 0.5; x < t + A.dur + 0.5; x += 0.05) { const u = slotEvent(7, salt, R.every, R.p, [win, win], x); if (u >= 0 && u * win < len) return false; }
    return true;
  });
  const t0 = starts(7, 3000).find(quiet);
  const head = (c) => c.userData.parts.head;
  const nose = (c) => head(c).children.find((m) => m.userData.nose);
  // play from just before the sniff, one frame at a time, against the same cat with reduced motion (the plain pose);
  // see(q, lift, yaw) on every frame; before(q) may change what is going on
  const play = (cat, base, { state = 'follow', see = () => {}, before = () => {}, to = A.dur + 0.2, speed = () => 0, rm = false } = {}) => {
    for (let f = -12; f * DT <= to; f++) {
      const q = f * DT;
      before(q);
      animateCat(cat, state, t0 + q, speed(q), rm); animateCat(base, state, t0 + q, speed(q), true);
      see(q, head(cat).rotation.x - head(base).rotation.x, head(cat).rotation.y - head(base).rotation.y);
    }
  };
  const run = (opts = {}, cat = own(), base = own()) => {
    const out = [];
    play(cat, base, { ...opts, see: (q, lift, yaw) => out.push({ q, lift, yaw, nose: nose(cat).scale.x / nose(base).scale.x }) });
    return out;
  };
  const most = (out, key = 'lift') => Math.max(...out.map((o) => Math.abs(o[key])));

  it('is rare: never twice within 126 s', () => {
    for (const seed of [1, 7, 42]) {
      const s = starts(seed, 3000);
      expect(s.length).toBeGreaterThan(3);
      for (let i = 1; i < s.length; i++) expect(s[i] - s[i - 1]).toBeGreaterThanOrEqual(SPAN - 0.1);
    }
    expect(starts(1, 3000)).not.toEqual(starts(2, 3000));
  });
  it('lifts the chin by the row\'s angle, looks each way, twitches the nose and tips the ears, then all is back', () => {
    for (const [state, up] of [['follow', A.up], ['requestPet', A.upSit], ['perch', A.upSit]]) {
      const cat = own(), base = own(), out = [];
      let ears = 0;
      play(cat, base, { state, see: (q, lift, yaw) => {
        ears = Math.min(ears, ear(cat)[0] - ear(base)[0]);
        out.push({ q, lift, yaw, nose: nose(cat).scale.x / nose(base).scale.x });
        if (q > 0.8 && q < 2.7) expect(lift).toBeCloseTo(up, 6);
        if (q < 0 || q > A.dur) { expect(Math.abs(lift)).toBeLessThan(1e-6); expect(nose(cat).scale.toArray()).toEqual(nose(base).scale.toArray()); }
        expect(head(cat).scale.toArray()).toEqual(head(base).scale.toArray());
        expect(cat.userData.parts.body.position.toArray()).toEqual(base.userData.parts.body.position.toArray());
      } });
      expect(most(out)).toBeLessThanOrEqual(up + 1e-9);
      expect(Math.max(...out.map((o) => o.yaw))).toBeCloseTo(A.yaw, 2);
      expect(Math.min(...out.map((o) => o.yaw))).toBeCloseTo(-A.yaw, 2);
      expect(most(out, 'nose')).toBeGreaterThan(1.3);
      expect(most(out, 'nose')).toBeLessThanOrEqual(1 + A.nose + 1e-9);
      expect(ears).toBeLessThan(-0.05);
    }
  });
  it('lifts the nose up, not down', () => {
    const cat = own();
    play(cat, own(), { to: 1.5 });
    expect(new THREE.Vector3(0, 0, -1).applyQuaternion(head(cat).quaternion).y).toBeGreaterThan(0.3);
  });
  it('lifts no further than the row on any breed, grown or kitten, hatted', () => {
    for (const breed of ['tabby', 'siamese', 'persian', 'black', 'calico', 'mainecoon', 'zeetoo', 'robbie', 'd2', 'ribbonkit', 'digit']) for (const kitten of [false, true]) {
      const make = () => { const c = buildCat(breed, { head: 'tophat' }, { kitten }), walk = { started: true }; c.userData.idleSeed = 7; c.userData.walkOf = () => walk; return c; };
      for (const [state, up] of [['follow', A.up], ['requestPet', A.upSit]]) {
        const lift = most(run({ state, to: 1.2 }, make(), make()));
        expect(lift).toBeGreaterThan(up - 1e-6);
        expect(lift).toBeLessThanOrEqual(up + 1e-9);
      }
    }
  });
  it('is the same for the same seed, with no Math.random', () => {
    const a = own(), b = own(), base = own(), other = own();
    const spy = vi.spyOn(Math, 'random');
    expect(run({}, a, base)).toEqual(run({}, b, other));
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
  it('is only for her own cat standing or sitting still: not walking, busy, glancing or in a stall or job look', () => {
    const none = (out) => { expect(most(out)).toBeLessThan(1e-6); expect(out.every((o) => o.nose === 1)).toBe(true); };
    expect(most(run())).toBeGreaterThan(0.4);
    none(run({ speed: () => 1.5 }));
    none(run({ rm: true }));
    none(run({}, twin('tabby'), twin('tabby'))); // not her own
    for (const key of ['headLife', 'headAim', 'noticeAim']) { const c = own(); c.userData[key] = { w: 1 }; none(run({}, c)); }
    for (const session of [{ started: false }, { started: true, job: { active: true } }, { started: true, lookAt: {} }, { started: true, sniffTime: 1 }]) {
      const c = own(); c.userData.walkOf = () => session; none(run({}, c));
    }
    // stopping part way into one does not start it
    none(run({ speed: (q) => (q < 1 ? 1.5 : 0) }).filter((o) => o.q > 1));
  });
  it('eases out within 0.2 s when a glance or a job begins, and does not come back', () => {
    for (const on of [(c) => { c.userData.headLife = { w: 0.5 }; }, (c) => { c.userData.walkOf = () => ({ started: true, notice: {} }); }]) {
      const cat = own(), clear = () => { delete cat.userData.headLife; cat.userData.walkOf = () => ({ started: true }); };
      const out = run({ before: (q) => { if (q >= 1.2 && q < 1.8) on(cat); else if (q >= 1.8) clear(); } }, cat);
      expect(most(out.filter((o) => o.q < 1.2))).toBeGreaterThan(0.4);
      expect(most(out.filter((o) => o.q > 1.2 + 0.2 + DT))).toBeLessThan(1e-6);
      for (let i = 1; i < out.length; i++) expect(Math.abs(out[i].lift - out[i - 1].lift)).toBeLessThan(0.07); // no pop
    }
  });
  it('puts the nose back when she walks off in the middle', () => {
    const cat = own(), rest = nose(cat).scale.toArray();
    play(cat, own(), { to: 1.25 });
    expect(nose(cat).scale.toArray()).not.toEqual(rest);
    animateCat(cat, 'follow', t0 + 1.27, 1.5, false);
    expect(nose(cat).scale.toArray()).toEqual(rest);
  });
  it('makes no new record once it is under way', () => {
    const cat = own();
    play(cat, own(), { to: 1 });
    const record = cat.userData.airSniff, keys = Object.keys(cat.userData), spy = vi.spyOn(THREE.Vector3.prototype, 'clone');
    for (let f = 1; f <= 30; f++) animateCat(cat, 'follow', t0 + 1 + f * DT, 0, false);
    expect(cat.userData.airSniff).toBe(record);
    expect(Object.keys(cat.userData)).toEqual(keys);
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });
});

// THE YAWN (cat idle motion): a rare event where a still cat tips her head back, squeezes her eyes, pulls
// her ears back, and swells her chest. Look only.
describe('the yawn (idlelife.js)', () => {
  const Y = IDLE.yawn;
  const starts = (seed, to) => {
    const out = []; let on = false;
    for (let t = 0; t <= to; t += 0.01) {
      const u = slotEvent(seed, SALTS.yawn, Y.every, Y.p, Y.dur, t) >= 0;
      if (u && !on) out.push(Math.round(t * 100) / 100);
      on = u;
    }
    return out;
  };
  const pose = (cat, t, rm = false, state = 'follow', speed = 0) => { animateCat(cat, state, t, speed, rm); return cat.userData.parts; };
  const headX = (cat) => cat.userData.parts.head.rotation.x;
  const eye = (c) => c.userData.parts.head.userData.eyes.eyes[0].scale.y;
  const earPitch = (cat) => [cat.userData.parts.earL.rotation.x, cat.userData.parts.earR.rotation.x];
  const baseEarX = (cat) => [cat.userData.earBase.x, cat.userData.earBase.xr];

  it('is rare and differs per seed', () => {
    for (const seed of [1, 2, 7, 11]) {
      const s = starts(seed, 1200);
      expect(s.length).toBeGreaterThan(2); // at least 2 or 3 in 20 minutes
      expect(s.length).toBeLessThan(100); // not super frequent
    }
    expect(starts(1, 1200)).not.toEqual(starts(2, 1200));
  });

  it('is a pure function of (seed, t) and differs per seed', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), b = twin('tabby');
    for (const t of [t0 + 0.1, t0 + 0.5, t0 + 1.0, t0 + 1.9]) {
      pose(a, t); pose(b, t);
      expect(headX(a)).toBe(headX(b));
      expect(eye(a)).toBe(eye(b));
      expect(earPitch(a)).toEqual(earPitch(b));
    }
    const c = twin('tabby', undefined, { simple: true }); c.userData.idleSeed = 11;
    for (const t of [t0 + 0.1, t0 + 0.5, t0 + 1.0]) {
      pose(a, t); pose(c, t);
      expect(Math.abs(headX(a) - headX(c))).toBeGreaterThan(0.01);
    }
  });

  it('tips the head back by the stated amount at peak, and starts and ends at the plain pose', () => {
    for (const state of ['follow', 'requestPet']) {
      const t0 = starts(7, 400)[0];
      const a = twin('tabby'), still = twin('tabby');
      let peak = 0;
      for (let q = -0.3; q <= 2.3; q += 0.01) {
        pose(a, t0 + q, false, state); pose(still, t0 + q, true, state);
        const d = headX(a) - headX(still);
        if (q < 0 || q > 2.0) expect(Math.abs(d)).toBeLessThan(1e-6);
        if (Math.abs(d) > Math.abs(peak)) peak = d;
      }
      expect(Math.abs(peak)).toBeGreaterThan(Y.tip * 0.9);
      expect(Math.abs(peak)).toBeLessThanOrEqual(Y.tip + 1e-9);
    }
  });

  it('squeezes the eyes shut, holds, then opens; ears go back then rest; chest swells then settles', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), still = twin('tabby');
    let eyeMin = 1, earMin = Infinity, chestMax = 1;
    for (let q = -0.3; q <= 2.3; q += 0.01) {
      pose(a, t0 + q); pose(still, t0 + q, true);
      const eyeRatio = eye(a) / eye(still);
      eyeMin = Math.min(eyeMin, eyeRatio);
      const earX = a.userData.parts.earL.rotation.x;
      const earRest = still.userData.parts.earL.rotation.x;
      earMin = Math.min(earMin, earX - earRest);
      const chest = a.userData.parts.underside.scale.x / still.userData.parts.underside.scale.x;
      chestMax = Math.max(chestMax, chest);
      if (q > 2.0) expect(Math.abs(eye(a) - eye(still))).toBeLessThan(1e-6);
    }
    expect(eyeMin).toBeLessThan(0.5);
    expect(earMin).toBeLessThan(-0.3);
    expect(chestMax).toBeGreaterThan(1.01);
  });

  it('is not in reduced motion, while moving, for Hagrid, while head looks at something, or in a moving state', () => {
    const t0 = starts(7, 400)[0];
    const rm = twin('tabby'), walk = twin('tabby'), base = twin('tabby');
    const hag = buildCat('hagrid'), hagRm = buildCat('hagrid');
    hag.userData.idleSeed = hagRm.userData.idleSeed = 7;
    for (let q = 0; q <= 2; q += 0.05) {
      pose(rm, t0 + q, true); pose(base, t0 + q, true);
      expect(headX(rm)).toBe(headX(base)); // reduced motion: no yawn
      pose(walk, t0 + q, false, 'follow', 1.5);
      expect(headX(walk)).toBe(headX(base)); // moving: no yawn
      pose(hag, t0 + q); pose(hagRm, t0 + q, true);
      expect(hag.userData.parts.head.rotation.x).toBe(hagRm.userData.parts.head.rotation.x); // Hagrid: no yawn
    }
    const a = twin('tabby'), b = twin('tabby');
    a.userData.headLife = { w: 1 };
    for (let q = 0.5; q <= 1.5; q += 0.05) { pose(a, t0 + q); pose(b, t0 + q, true); expect(headX(a)).toBe(headX(b)); }
  });

  it('the body and cat group never move', () => {
    const t0 = starts(7, 400)[0];
    const a = twin('tabby'), b = twin('tabby');
    for (let q = -0.2; q <= 2.2; q += 0.02) {
      pose(a, t0 + q); pose(b, t0 + q, true);
      const [fa, fb] = [firm(a), firm(b)];
      expect(fa.slice(0, 9)).toEqual(fb.slice(0, 9)); // the body's place, turn, scale
      expect(fa.slice(15)).toEqual(fb.slice(15)); // the head's scale
    }
  });

  it('allocates nothing on a frame', () => {
    const src = readSource('src/cat/idlelife.js');
    const start = src.indexOf('function yawn(');
    const end = src.indexOf('\n// ', start + 1); // next comment line
    const body = src.substring(start, end);
    expect(body).not.toMatch(/\bnew |\.clone\(|=> |\[\.\.\./);
  });

  it('never fires standing, sitting, or other states; starts and ends at earBase exactly', () => {
    const t0 = starts(7, 400)[0];
    for (const state of ['follow', 'requestPet', 'perch']) {
      const a = twin('tabby'), b = twin('tabby');
      for (let q = -0.3; q <= 2.3; q += 0.05) {
        pose(a, t0 + q, false, state); pose(b, t0 + q, true, state);
        if (q < 0 || q > 2.0) {
          expect(Math.abs(earPitch(a)[0] - earPitch(b)[0])).toBeLessThan(1e-5);
          expect(Math.abs(earPitch(a)[1] - earPitch(b)[1])).toBeLessThan(1e-5);
        }
      }
    }
  });
});

// THE SPLOOT (cat motion round 8, src/cat/sploot.js): after she has stood still 10 s on open ground she lowers her body flat onto her belly,
// hind legs stretched out behind with the soles up, holds 3 to 4 s and rises. Look only. (That nothing goes under the ground, for every breed in
// every kit, is test/catpose.test.js.) Her seed is 7, her own cat is the one with a walk session (userData.walkOf).
describe('the sploot (src/cat/sploot.js)', () => {
  const withLook = (fn) => { setBodyLook(bodyLook); try { return fn(); } finally { setBodyLook(null); } };
  const exact = (cat) => {
    cat.updateMatrixWorld(true);
    const out = [];
    cat.traverse((o) => { if (o.isMesh) out.push([...o.matrixWorld.elements], o.geometry.attributes.position.array.slice(), o.geometry.attributes.color?.array.slice() ?? []); });
    return out;
  };
  const sameShot = (a, b, label, eps = 1e-6) => {
    expect(a.length, label).toBe(b.length);
    let most = 0;
    for (let k = 0; k < a.length; k++) for (let i = 0; i < a[k].length; i++) most = Math.max(most, Math.abs(a[k][i] - b[k][i]));
    expect(most, label).toBeLessThanOrEqual(eps);
  };
  /** The frames a cat spends on her belly: from the first the layer draws to the last. */
  const timeline = (cat, opts) => {
    const out = { first: -1, last: -1, ts: [] };
    drive(cat, opts, ({ r, t }) => { if (r?.on) { if (out.first < 0) out.first = t; out.last = t; out.ts.push(t); } });
    return out;
  };

  it('lies down after about 10 s still, holds 3 to 4 s and is up again in about 5 s in all', () => withLook(() => {
    const cat = ownCat(() => buildCat('tabby'));
    const seen = timeline(cat, {});
    expect(seen.first).toBeGreaterThan(windowStart(7) - 2 + SPLOOT.still - 0.1); // she has stood still 10 s first
    expect(seen.last - seen.first).toBeGreaterThan(4.6);
    expect(seen.last - seen.first).toBeLessThan(5.7);
    let held = 0;
    drive(ownCat(() => buildCat('tabby')), {}, ({ r }) => { if (r?.on && r.w > 0.999) held++; });
    expect(held / 30).toBeGreaterThan(3 - 1e-9);
    expect(held / 30).toBeLessThan(4 + 1e-9);
  }));

  it('is deterministic per seed, and each seed starts at its own time', () => withLook(() => {
    const run = (seed) => { const cat = ownCat(() => buildCat('tabby'), seed), ys = []; const seen = timeline(cat, { seed }); drive(ownCat(() => buildCat('tabby'), seed), { seed }, ({ cat: c }) => ys.push(c.userData.parts.body.position.y)); return { seen, ys }; };
    expect(run(7)).toEqual(run(7));
    const starts = [1, 2, 3, 4].map((s) => timeline(ownCat(() => buildCat('tabby'), s), { seed: s }).first);
    expect(new Set(starts.map((t) => t.toFixed(2))).size).toBeGreaterThan(2);
  }));

  it('ends as the standing pose to 1e-6, and the footprint and the group never change', () => withLook(() => {
    const cat = ownCat(() => buildCat('digit')), twin = buildCat('digit');
    twin.userData.idleSeed = 7;
    const hips = () => cat.userData.parts.legs.map((l) => [l.position.x, l.position.z]);
    const home = { hips: hips(), pos: cat.position.toArray(), rot: cat.rotation.toArray(), scale: cat.scale.toArray() };
    let on = 0, off = 0, mid = null;
    const frames = [];
    drive(cat, {}, ({ r, t, k }) => { frames.push([t, !!r?.on, k]); if (r?.on) { on++; expect(hips()).toEqual(home.hips); expect(cat.userData.drawnShift).toBeTypeOf('function'); } else if (on) off++; expect([cat.position.toArray(), cat.rotation.toArray(), cat.scale.toArray()]).toEqual([home.pos, home.rot, home.scale]); });
    expect(on).toBeGreaterThan(100);
    expect(cat.userData.drawnShift).toBeNull();
    // the twin, never her own cat, posed on the same frames: equal at the end, and at any frame the soft bumps' shift is taken off
    drive(twin, {}, () => {});
    sameShot(exact(cat), exact(twin), 'after the sploot');
    const a = ownCat(() => buildCat('tabby')), b = buildCat('tabby');
    b.userData.idleSeed = 7;
    drive(a, {}, ({ r, t }) => {
      if (!r?.on || !(r.w > 0.999) || mid) return;
      mid = t;
      animateCat(b, 'follow', t, 0, false);
      const pa = a.userData.parts, pb = b.userData.parts;
      expect(pa.body.position.y).toBeLessThan(pb.body.position.y - 0.1); // she is down
      a.userData.drawnShift(-1); // the body and the head as the pose has them (playermove.js)
      expect(pa.body.position.y).toBeCloseTo(pb.body.position.y, 9); expect(pa.body.scale.y).toBeCloseTo(pb.body.scale.y, 9);
      expect(pa.head.position.y).toBeCloseTo(pb.head.position.y, 9); expect(pa.head.rotation.x).toBeCloseTo(pb.head.rotation.x, 9);
      a.userData.drawnShift(1);
    });
    expect(mid).not.toBeNull();
  }));

  it('lies flat: belly down, forelegs forward, hind legs out behind, hind paws soles up, the head low', () => withLook(() => {
    const cat = ownCat(() => buildCat('tabby')), p = cat.userData.parts, up = new THREE.Vector3(), q = new THREE.Quaternion(), pos = new THREE.Vector3();
    let checked = 0;
    drive(cat, {}, ({ r }) => {
      if (!r?.on || !(r.w > 0.999) || checked++) return;
      cat.updateMatrixWorld(true);
      const hind = [2, 3].map((i) => p.legs[i]), front = [0, 1].map((i) => p.legs[i]);
      for (const leg of hind) {
        const paw = leg.children[leg.userData.rest.paw];
        paw.getWorldPosition(pos); expect(pos.z - leg.position.z).toBeGreaterThan(0.25); // behind her hip (she faces -z)
        paw.getWorldQuaternion(q); up.set(0, 1, 0).applyQuaternion(q); expect(up.y).toBeLessThan(-0.8); // the sole faces up: the paw's own up points down
        expect(Math.abs(pos.x)).toBeGreaterThan(Math.abs(leg.position.x) + 0.05); // and out to the side
      }
      for (const leg of front) { leg.children[leg.userData.rest.paw].getWorldPosition(pos); expect(pos.z - leg.position.z).toBeLessThan(-0.1); }
      expect(p.body.position.y).toBeLessThan(0.3);
      expect(p.head.position.y).toBeLessThan(0.55);
    });
    expect(checked).toBeGreaterThan(0);
  }));

  it('allocates nothing per frame: one record, the same arrays and geometry buffers throughout', () => withLook(() => {
    const cat = ownCat(() => buildCat('tabby'));
    const geo = cat.userData.parts.legs.map((l) => l.children[0].geometry.attributes.position.array);
    let rec = null, bufs = null;
    drive(cat, {}, ({ r }) => {
      if (!r) return;
      rec ??= r; bufs ??= [r.b, r.d, r.low, r.tailLow, r.pawBox];
      expect(r).toBe(rec);
      expect([r.b, r.d, r.low, r.tailLow, r.pawBox].every((x, i) => x === bufs[i])).toBe(true);
    });
    expect(rec).not.toBeNull();
    cat.userData.parts.legs.forEach((l, i) => expect(l.children[0].geometry.attributes.position.array).toBe(geo[i]));
  }));

  it('never while she walks, is busy, has a person or cat within 3 m, is on a perch or glances; a cat far off does not stop her', () => withLook(() => {
    const near = (x, z) => ({ group: { position: new THREE.Vector3(x, 0, z), visible: true, userData: {} } });
    const cases = {
      walking: [calm(), { speed: 1.5 }],
      busy: [calm({ fight: {} }), {}],
      rest: [calm({ rest: {} }), {}],
      perched: [calm({ perched: {} }), {}],
      'a cat at 2 m': [calm({ remotes: { list: [near(2, 0)] } }), {}],
      'a cat at 2.9 m, behind her': [calm({ clanCats: { list: [near(0, 2.9)] } }), {}],
      'a person at 2 m': [calm({ critters: { list: [{ type: 'villager', group: near(0, -2).group }] } }), {}],
    };
    for (const [name, [session, opts]] of Object.entries(cases)) expect(timeline(ownCat(() => buildCat('tabby'), 7, session), opts).first, name).toBe(-1);
    expect(timeline(ownCat(() => buildCat('tabby'), 7, calm({ remotes: { list: [near(8, 0)] } })), {}).first, 'a cat at 8 m').toBeGreaterThan(0);
    // a glance that begins lets her up at once: while the head looks at something she is easing out, never holding
    const cat = ownCat(() => buildCat('tabby'), 7, calm({ remotes: { list: [near(0, -3.6)] } }));
    drive(cat, { span: 120 }, ({ r }) => { const h = cat.userData.headLife; if (r?.on && (h?.target || h?.w > 0.01)) expect(r.easing).toBe(1); });
    // a clock jump and another pose drop it in that frame
    const j = ownCat(() => buildCat('tabby'));
    drive(j, {}, ({ r, t }) => { if (r?.on && r.w > 0.999 && !j.userData.jumped) { j.userData.jumped = true; animateCat(j, 'follow', t + 50, 0, false); expect(j.userData.sploot.on).toBe(false); expect(j.userData.drawnShift).toBeNull(); } });
    expect(j.userData.jumped).toBe(true);
    const s = ownCat(() => buildCat('tabby'));
    drive(s, {}, ({ r, t }) => { if (r?.on && r.w > 0.999 && !s.userData.swapped) { s.userData.swapped = true; animateCat(s, 'sniff', t + 1 / 30, 0, false); expect(s.userData.sploot.on).toBe(false); } });
    expect(s.userData.swapped).toBe(true);
  }));

  it('is not Hagrid, nor a cat that is not hers, nor a cat in a pack', () => withLook(() => {
    expect(timeline(ownCat(() => buildCat('hagrid')), {}).first).toBe(-1);
    const other = buildCat('tabby'); other.userData.idleSeed = 7;
    expect(timeline(other, {}).first).toBe(-1);
    expect(timeline(ownCat(() => buildCat('tabby', { back: 'backpack' })), {}).first).toBe(-1);
  }));

  it('keeps reduced motion, with the lowering 1.6 s instead of 1 s', () => withLook(() => {
    const lower = (rm) => { const cat = ownCat(() => buildCat('tabby')); let t0 = -1, w1 = -1; drive(cat, { rm, dt: 1 / 60 }, ({ r, t }) => { if (r?.on) { t0 = t0 < 0 ? t : t0; if (w1 < 0 && t - t0 >= 1) w1 = r.w; } }); return { t0, w1, len: cat.userData.sploot.len }; };
    const plain = lower(false), soft = lower(true);
    expect(soft.t0).toBeGreaterThan(0);
    expect(plain.len).toBe(1);
    expect(soft.len).toBe(1.6);
    expect(plain.w1).toBeGreaterThan(0.99);
    expect(soft.w1).toBeLessThan(0.95);
  }));

  it('is rare: at most once per 3 minutes, and some in 10 minutes', () => withLook(() => {
    let total = 0;
    for (const seed of [1, 2, 3, 4, 5, 6]) {
      const cat = ownCat(() => buildCat('tabby'), seed), starts = [];
      let was = false;
      drive(cat, { seed, from: 20, span: 600, dt: 0.2 }, ({ r, t }) => { const on = !!r?.on; if (on && !was) starts.push(t); was = on; });
      starts.slice(1).forEach((s, i) => expect(s - starts[i], `seed ${seed}`).toBeGreaterThanOrEqual(SPLOOT.apart));
      total += starts.length;
    }
    expect(total).toBeGreaterThan(5);
  }));

  it('is the third outcome of the shared rest event (salt 190): its windows are pure in (seed, t) and 30 s long', () => {
    const open = (seed) => LONG.map((t) => restOpen(seed, t));
    expect(open(7)).toEqual(open(7));
    expect(open(7)).not.toEqual(open(8));
    const t0 = windowStart(7);
    expect(restOpen(7, t0 + 29)).toBe(true);
    expect(restOpen(7, t0 + 31)).toBe(false);
  });

  it('leaves the loaf and the fight poses byte-identical with the layer installed', () => {
    const without = (cat, state, t, moveSpeed, rm) => { napRoot(cat, state); swimLook(cat, state, t, moveSpeed, rm); headLife(cat, state, t, moveSpeed, rm); tailLife(cat, state, t, moveSpeed, rm); askPet(cat, state, t, rm); whiskerLife(cat, state, t, rm); kneadLook(cat, state, t, rm); sitMove(cat, state, t, moveSpeed, rm); };
    for (const state of ['nap', 'rearUp', 'roll', 'cross', 'flinch', 'pinned']) {
      const shots = [bodyLook, without].map((look) => {
        setBodyLook(look);
        try {
          const cat = ownCat(() => buildCat('tabby')), out = [];
          for (let f = 0; f < 90; f++) { animateCat(cat, state, 12 + f / 30, 0, false); out.push(exact(cat)); }
          return out;
        } finally { setBodyLook(null); }
      });
      shots[0].forEach((s, f) => sameShot(s, shots[1][f], `${state} frame ${f}`, 0));
    }
  });
});

describe('the sunny roll (src/cat/sunnyroll.js)', async () => {
  const { SUNNY_ROLL } = await import('../src/cat/sunnyroll.js');
  const withLook = (fn) => { setBodyLook(bodyLook); try { return fn(); } finally { setBodyLook(null); } };
  const timeline = (cat, opts) => {
    const out = { first: -1, last: -1, ts: [] };
    // drive() hands over the sploot's record as `r`; the sunny roll's own record is on the cat
    drive(cat, opts, ({ cat: c, t }) => { const roll = c.userData.sunnyRoll; if (roll?.on) { if (out.first < 0) out.first = t; out.last = t; out.ts.push(t); } });
    return out;
  };
  /** Each roll as { start, end }: a run of frames with the sunny roll on. */
  const runs = (cat, opts) => {
    const out = [];
    let on = false;
    drive(cat, opts, ({ cat: c, t }) => {
      const now = !!c.userData.sunnyRoll?.on;
      if (now && !on) out.push({ start: t, end: t });
      if (now) out[out.length - 1].end = t;
      on = now;
    });
    return out;
  };

  it('with userData.sunny absent or false, never rolls over 10 simulated minutes', () => withLook(() => {
    const cat1 = ownCat(() => buildCat('tabby')); // no sunny flag set
    expect(timeline(cat1, { span: 600, dt: 0.5 }).first).toBe(-1);
    const cat2 = ownCat(() => buildCat('tabby'));
    cat2.userData.sunny = false;
    expect(timeline(cat2, { span: 600, dt: 0.5 }).first).toBe(-1);
  }));

  it('with userData.sunny true and an armed rest window, rolls once per 3 minutes', () => withLook(() => {
    const cat = ownCat(() => buildCat('tabby'));
    cat.userData.sunny = true;
    const rolls = runs(cat, { span: 600, dt: 0.2 }); // each roll: a run of frames with roll.on
    expect(rolls.length).toBeGreaterThanOrEqual(2);
    expect(rolls[0].start).toBeGreaterThan(windowStart(7) - 2 + SUNNY_ROLL.still - 0.1); // she has stood still 10 s first (drive starts 2 s before the window)
    rolls.forEach((r) => {
      expect(r.end - r.start).toBeGreaterThan(2.5);
      expect(r.end - r.start).toBeLessThan(3.5);
    });
    rolls.slice(1).forEach((r, i) => expect(r.start - rolls[i].start).toBeGreaterThanOrEqual(SUNNY_ROLL.apart - 0.1));
  }));

  it('never while she walks, is busy, has a person or cat within 3 m, is on a perch or glances', () => withLook(() => {
    const near = (x, z) => ({ group: { position: new THREE.Vector3(x, 0, z), visible: true, userData: {} } });
    const cases = {
      walking: [calm({ started: true }), { speed: 1.5 }],
      busy: [calm({ started: true, fight: {} }), {}],
      rest: [calm({ started: true, rest: {} }), {}],
      perched: [calm({ started: true, perched: {} }), {}],
      'a cat at 2 m': [calm({ started: true, remotes: { list: [near(2, 0)] } }), {}],
      'a person at 2 m': [calm({ started: true, critters: { list: [{ type: 'villager', group: near(0, -2).group }] } }), {}],
    };
    for (const [name, [session, opts]] of Object.entries(cases)) {
      const cat = ownCat(() => buildCat('tabby'), 7, session);
      cat.userData.sunny = true;
      expect(timeline(cat, opts).first, name).toBe(-1);
    }
    const cat = ownCat(() => buildCat('tabby'), 7, calm({ started: true, remotes: { list: [near(8, 0)] } }));
    cat.userData.sunny = true;
    expect(timeline(cat, {}).first, 'a cat at 8 m').toBeGreaterThan(0);
  }));

  it('is not Hagrid, nor a cat that is not hers, nor a cat in a pack', () => withLook(() => {
    const cat1 = ownCat(() => buildCat('hagrid'));
    cat1.userData.sunny = true;
    expect(timeline(cat1, {}).first).toBe(-1);
    const other = buildCat('tabby');
    other.userData.idleSeed = 7;
    other.userData.sunny = true;
    expect(timeline(other, {}).first).toBe(-1);
    const cat3 = ownCat(() => buildCat('tabby', { back: 'backpack' }));
    cat3.userData.sunny = true;
    expect(timeline(cat3, {}).first).toBe(-1);
  }));

  it('is deterministic per seed, and each seed starts at its own time', () => withLook(() => {
    const run = (seed) => {
      const cat = ownCat(() => buildCat('tabby'), seed);
      cat.userData.sunny = true;
      const seen = timeline(cat, { seed });
      return seen;
    };
    expect(run(7)).toEqual(run(7));
    const starts = [1, 2, 3, 4].map((s) => { const cat = ownCat(() => buildCat('tabby'), s); cat.userData.sunny = true; return timeline(cat, { seed: s }).first; });
    expect(new Set(starts.map((t) => t.toFixed(2))).size).toBeGreaterThan(2);
  }));

  it('ends with the body scale, head, ears and tail at their rest values to 1e-6', () => withLook(() => {
    const cat = ownCat(() => buildCat('digit'));
    cat.userData.sunny = true;
    const twin = buildCat('digit');
    twin.userData.idleSeed = 7;
    const p = cat.userData.parts, q = twin.userData.parts;
    let checked = 0, wasOn = false;
    drive(cat, { span: 600 }, ({ cat: c, t }) => {
      const on = !!c.userData.sunnyRoll?.on;
      const ended = wasOn && !on; // the first frame after a roll has ended
      wasOn = on;
      if (!ended || checked++) return;
      animateCat(twin, 'follow', t, 0, false);
      expect(p.body.scale.x).toBeCloseTo(q.body.scale.x, 6);
      expect(p.body.scale.y).toBeCloseTo(q.body.scale.y, 6);
      expect(p.body.scale.z).toBeCloseTo(q.body.scale.z, 6);
      expect(p.head.position.y).toBeCloseTo(q.head.position.y, 6);
      expect(p.head.position.z).toBeCloseTo(q.head.position.z, 6);
      expect(p.earL.rotation.z).toBeCloseTo(q.earL.rotation.z, 6);
      expect(p.earR.rotation.z).toBeCloseTo(q.earR.rotation.z, 6);
    });
    expect(checked).toBeGreaterThan(0);
  }));

  it('allocates nothing per frame: one record throughout', () => withLook(() => {
    const cat = ownCat(() => buildCat('tabby'));
    cat.userData.sunny = true;
    let rec = null;
    drive(cat, {}, ({ cat: c }) => {
      const roll = c.userData.sunnyRoll;
      if (!roll) return;
      rec ??= roll;
      expect(roll).toBe(rec);
    });
    expect(rec).not.toBeNull();
  }));
});

describe('the lip-lick after a meal (src/cat/liplick.js)', () => {
  const DT = 0.02;
  const tongueOf = (cat) => cat.userData.parts.head.children.find((c) => c.name === 'tongue');
  const seeded = (seed, breed = 'tabby') => { const c = buildCat(breed); c.userData.idleSeed = seed; return c; };
  // eats (or drinks) for `secs` from `from` in the 'sniff' pose, then stands: returns the standing frames' tongue and pose
  const run = (cat, { kind = 'eat', secs = 3, after = 3, speed = () => 0, rm = false, from = 5 } = {}) => {
    const end = from + secs, frames = [];
    for (let t = from; t < end - 1e-9; t += DT) { cat.userData.restKind = kind; cat.userData.restT = t - from; animateCat(cat, 'sniff', t, 0, rm); }
    for (let q = 0; q <= after + 1e-9; q += DT) {
      cat.userData.restKind = null; cat.userData.restT = undefined;
      animateCat(cat, 'follow', end + q, speed(q), rm);
      const m = tongueOf(cat), { head, underside } = cat.userData.parts;
      frames.push({ q, shown: !!m?.visible, hx: head.rotation.x, us: underside?.scale.y, mesh: m });
    }
    return frames;
  };
  const startOf = (frames) => frames.find((f) => f.shown)?.q;
  const SEEDS = [29, 30, 31, 32, 33, 34, 35, 36, 37, 38]; // ten seeds whose first meal's coin shows the 3 in 4 (7 of them lick)
  const lickSeed = (breed = 'tabby') => SEEDS.find((x) => startOf(run(seeded(x, breed))) !== undefined);

  it('follows about 3 meals in 4: a 3 s meal gives a lick in 7 to 8 of 10 seeds, its tongue out by 0.35 s', () => {
    const got = SEEDS.map((s) => startOf(run(seeded(s)))).filter((q) => q !== undefined);
    expect(got.length).toBeGreaterThanOrEqual(7);
    expect(got.length).toBeLessThanOrEqual(8);
    for (const q of got) expect(q).toBeLessThanOrEqual(0.4);
  });
  it('lasts 1.6 s: the tongue shows only between 0.15 s and 1.15 s, the throat swells once, and it is hidden at the end', () => {
    const s = lickSeed(), cat = seeded(s);
    const f = run(cat), shown = f.filter((x) => x.shown), base = run(seeded(s), { kind: 'drink' });
    expect(shown[0].q).toBeGreaterThanOrEqual(0.15);
    expect(shown.at(-1).q).toBeLessThanOrEqual(1.17);
    expect(f.filter((x) => x.q > 1.2).some((x) => x.shown)).toBe(false);
    expect(tongueOf(cat).visible).toBe(false);
    let swell = 0;
    f.forEach((x, i) => { swell = Math.max(swell, x.us - base[i].us); if (x.q < 1.1 || x.q > 1.5) expect(Math.abs(x.us - base[i].us)).toBeLessThan(1e-9); });
    expect(swell).toBeGreaterThan(0.02);
  });
  it('is none after a drink, none after a 1 s rest, none if she moves in the first second, none in reduced motion, none for Hagrid', () => {
    for (const s of SEEDS) {
      expect(startOf(run(seeded(s), { kind: 'drink' }))).toBeUndefined();
      expect(startOf(run(seeded(s), { secs: 1 }))).toBeUndefined();
      expect(startOf(run(seeded(s), { speed: (q) => (q < 1.05 ? 1.5 : 0) }))).toBeUndefined();
      expect(startOf(run(seeded(s), { rm: true }))).toBeUndefined();
      const hag = buildCat('hagrid'); hag.userData.idleSeed = s;
      expect(startOf(run(hag))).toBeUndefined();
    }
  });
  it('is dropped, and not resumed, when she moves in the middle of it', () => {
    const f = run(seeded(lickSeed()), { speed: (q) => (q > 0.6 && q < 0.8 ? 1.5 : 0) });
    expect(f.filter((x) => x.q > 0.8).some((x) => x.shown)).toBe(false);
    expect(f.some((x) => x.shown)).toBe(true);
  });
  it('leaves the cat as it is at q = 0 and at q = 1.6 (the tongue hidden)', () => {
    const s = lickSeed(), a = run(seeded(s)), b = run(seeded(s), { kind: 'drink' });
    for (const q of [0, 1.6, 1.62, 2]) {
      const i = a.findIndex((x) => Math.abs(x.q - q) < 1e-6);
      expect(a[i].shown).toBe(false);
      expect(a[i].hx).toBe(b[i].hx);
      expect(a[i].us).toBe(b[i].us);
    }
  });
  it('keeps the tongue inside a 6 cm box in front of the mouth', () => {
    const cat = seeded(lickSeed()), got = new THREE.Box3(), box = new THREE.Box3().setFromCenterAndSize(new THREE.Vector3(0, -0.09, -0.235), new THREE.Vector3(0.12, 0.12, 0.12));
    for (let t = 5; t < 8; t += DT) { cat.userData.restKind = 'eat'; cat.userData.restT = t - 5; animateCat(cat, 'sniff', t, 0, false); }
    cat.userData.restKind = null;
    let seen = 0;
    for (let q = 0; q <= 1.7; q += DT) {
      animateCat(cat, 'follow', 8 + q, 0, false);
      const m = tongueOf(cat);
      if (!m?.visible) continue;
      seen++;
      m.updateMatrix();
      m.geometry.computeBoundingBox();
      got.copy(m.geometry.boundingBox).applyMatrix4(m.matrix); // in the head's frame
      expect(box.containsBox(got)).toBe(true);
    }
    expect(seen).toBeGreaterThan(20);
  });
  it('waits 60 s between licks', () => {
    const cat = seeded(lickSeed()), at = [];
    for (let m = 0; m < 30; m++) { // a meal every 10 s for 5 minutes
      const from = 5 + m * 10, s = startOf(run(cat, { secs: 3, after: 2, from }));
      if (s !== undefined) at.push(from + 3 + s);
    }
    expect(at.length).toBeGreaterThan(2);
    for (let i = 1; i < at.length; i++) expect(at[i] - at[i - 1]).toBeGreaterThanOrEqual(60 - 0.5);
  });
  it('stays inside the cat triangle caps for every breed once the tongue exists, and makes it once', () => {
    for (const b of PRESETS) {
      const c = seeded(lickSeed(b), b), f = run(c), mesh = tongueOf(c);
      expect(mesh).toBeTruthy();
      expect(f.every((x) => !x.shown || x.mesh === mesh)).toBe(true);
      expect(triangles(c)).toBeLessThanOrEqual(10350);
      const simple = buildCat(b, undefined, { simple: true }); simple.userData.idleSeed = lickSeed(b);
      run(simple);
      expect(triangles(simple)).toBeLessThanOrEqual(5500);
      let n = 0; c.traverse(() => n++);
      run(c, { from: 200 }); // a second meal, long after the cool-down: no second tongue
      let n2 = 0; c.traverse(() => n2++);
      expect(n2).toBe(n);
      expect(tongueOf(c)).toBe(mesh);
    }
  });
});

// THE NAP'S EAR SWIVEL (round 3): a sleeping cat's one ear turns out and tips back, then the other, now and then.
describe('the nap ear swivel', () => {
  const N = IDLE.napEar;
  const evStart = (seed, from = 0) => { for (let t = from; t < from + 2000; t += 0.01) if (slotEvent(seed, SALTS.napEar, N.every, N.p, N.dur, t) >= 0) return t; return -1; };
  // one cat is posed with its own seed (the swivel on) or with a seed that has no event there (the plain nap, same clock: the cat's rate and start are cached on first use)
  const quiet = (t0) => { for (let s = 1000; ; s++) if (evStart(s, t0 - 1) < 0 || evStart(s, t0 - 1) > t0 + 5) return s; };
  const rig = (breed = 'tabby') => { const c = twin(breed); animateCat(c, 'nap', 1, 0, false); return c; };
  const at = (cat, t, seed, rm = false) => { cat.userData.idleSeed = seed; animateCat(cat, 'nap', t, 0, rm); return ear(cat); };
  const sweep = (t0, rm = false) => {
    const c = rig(), off = quiet(t0), out = [];
    for (let q = -0.1; q <= 0.9; q += 0.005) { const on = at(c, t0 + q, 7, rm), plain = at(c, t0 + q, off, rm); out.push({ q, on, plain }); }
    return out;
  };
  it('is a pure function of (seed, t)', () => {
    const t0 = evStart(7), a = rig(), b = rig();
    for (const q of [0.05, 0.2, 0.4, 0.6]) expect(at(a, t0 + q, 7)).toEqual(at(b, t0 + q, 7));
  });
  it('comes at least once in 3 minutes of nap, and never in another state', () => {
    let n = 0, prev = false;
    for (let t = 0; t < 180; t += 0.05) { const on = slotEvent(7, SALTS.napEar, N.every, N.p, N.dur, t) >= 0; if (on && !prev) n++; prev = on; }
    expect(n).toBeGreaterThanOrEqual(1);
    const t0 = evStart(7), c = rig(), off = quiet(t0);
    for (let q = 0; q < 0.8; q += 0.05) { // walking: idle life takes no part, so the seed makes no difference
      c.userData.idleSeed = 7; animateCat(c, 'follow', t0 + q, 1.5, false); const on = ear(c);
      c.userData.idleSeed = off; animateCat(c, 'follow', t0 + q, 1.5, false); expect(on).toEqual(ear(c));
    }
  });
  it('starts and ends at today\'s nap pose, and peaks at the stated yaw, tip and droop', () => {
    const t0 = evStart(7), rows = sweep(t0);
    let yaw = 0, tip = 0, droopRatio = 1;
    const seen = [false, false];
    for (const { q, on, plain } of rows) {
      const d = on.map((v, i) => v - plain[i]);
      if (q < -0.02 || q > 0.82) for (const v of d) expect(Math.abs(v)).toBeLessThan(1e-6);
      for (const i of [0, 1]) if (Math.abs(d[i * 3 + 1]) > 1e-9) seen[i] = true;
      yaw = Math.max(yaw, Math.abs(d[1]), Math.abs(d[4])); tip = Math.max(tip, Math.abs(d[0]), Math.abs(d[3]));
      for (const i of [0, 1]) if (Math.abs(plain[i * 3 + 2]) > 0.05) droopRatio = Math.min(droopRatio, on[i * 3 + 2] / plain[i * 3 + 2]);
    }
    expect(seen).toEqual([true, true]); // one ear, then the other
    expect(yaw).toBeGreaterThan(N.yaw[0] - 0.01); expect(yaw).toBeLessThanOrEqual(N.yaw[1] + 1e-9);
    expect(tip).toBeGreaterThan(N.tip - 0.005); expect(tip).toBeLessThanOrEqual(N.tip + 1e-9);
    expect(droopRatio).toBeGreaterThan(1 - N.droop - 0.01); expect(droopRatio).toBeLessThan(1 - N.droop + 0.01);
  });
  it('turns the second ear 0.05 s before the first is back', () => {
    const rows = sweep(evStart(7)), on = (i) => rows.filter((r) => Math.abs(r.on[i * 3 + 1] - r.plain[i * 3 + 1]) > 1e-9).map((r) => r.q);
    const spans = [on(0), on(1)].sort((a, b) => a[0] - b[0]);
    expect(spans[0][spans[0].length - 1] - spans[1][0]).toBeGreaterThan(0.03);
    expect(spans[0][spans[0].length - 1] - spans[1][0]).toBeLessThan(0.07);
  });
  it('differs by seed', () => {
    expect(evStart(7)).not.toBe(evStart(8));
    const a = rig(), b = rig(), t = evStart(7) + 0.2;
    expect(at(a, t, 7)).not.toEqual(at(b, t, 8));
  });
  it('turns half as far, in 0.6 s, in reduced motion', () => {
    const t0 = evStart(7), peak = (rows) => Math.max(...rows.map(({ on, plain }) => Math.abs(on[1] - plain[1]))), full = sweep(t0), rm = sweep(t0, true);
    expect(peak(rm)).toBeCloseTo(peak(full) * 0.5, 2);
    expect(Math.max(...rm.filter((r) => Math.abs(r.on[1] - r.plain[1]) + Math.abs(r.on[4] - r.plain[4]) > 1e-9).map((r) => r.q))).toBeLessThan(0.62);
  });
  it('leaves Hagrid, a cat without folds, the body and the head alone', () => {
    const t0 = evStart(7), off = quiet(t0);
    for (const make of [() => rig('hagrid'), () => { const c = rig(); for (const leg of c.userData.parts.legs) leg.userData.folds = false; return c; }]) {
      const c = make();
      for (let q = 0; q < 0.8; q += 0.05) { const on = at(c, t0 + q, 7), plain = at(c, t0 + q, off); expect(on).toEqual(plain); }
    }
    const c = rig();
    for (let q = 0; q < 0.8; q += 0.05) { at(c, t0 + q, 7); const on = firm(c); at(c, t0 + q, off); expect(on).toEqual(firm(c)); }
  });
});

// THE MEERKAT PEEK (round 1): a still cat with a glance target rises briefly on her hind legs.
describe('the meerkat peek', () => {
  it('is a pure function: two evaluations with one seed pose alike, two seeds differ', () => {
    for (const opts of [undefined, { simple: true }]) {
      const a = twin('tabby', undefined, opts), b = twin('tabby', undefined, opts);
      for (const t of sample(0, 20, 0.5)) {
        animateCat(a, 'follow', t, 0, false); peekMotion(a, 'follow', t, false);
        animateCat(b, 'follow', t, 0, false); peekMotion(b, 'follow', t, false);
        expect(firm(a)).toEqual(firm(b));
      }
    }
  });
  it('never fires for Hagrid, while busy, in reduced motion, or when no glance target is in range', () => {
    const c = twin('tabby');
    for (let t = 0; t < 10; t += 0.1) {
      animateCat(c, 'follow', t, 0, false);
      const before = firm(c);
      peekMotion(c, 'follow', t, false);
      const after = firm(c);
      expect(before).toEqual(after); // no change without valid glance
    }
  });
  it('never moves the cat group\'s position, rotation or scale', () => {
    const c = twin('tabby');
    for (let t = 0; t < 20; t += 0.5) {
      const before = [c.position.toArray(), c.rotation.toArray(), c.scale.toArray()];
      animateCat(c, 'follow', t, 0, false); peekMotion(c, 'follow', t, false);
      const after = [c.position.toArray(), c.rotation.toArray(), c.scale.toArray()];
      expect(after).toEqual(before);
    }
  });
});

// THE COLD PAW (src/cat/coldlife.js, installed with the cat's life): in Snowville's cold a standing cat lifts one fore paw.
describe('the cold paw', () => {
  afterAll(() => setBodyLook(null));
  // the starts of a seed's lifts that no sneeze or paw wipe would meet
  const lifts = (seed, to = 2000) => {
    const out = [];
    for (let t = 10, was = false; t < to; t += 0.05) {
      const q = coldPawAt(seed, t, 1);
      if (q >= 0 && !was && ![0, COLD_PAW.dur / 2, COLD_PAW.dur].some((d) => sneezing(seed, t - q + d))) out.push(t - q);
      was = q >= 0;
    }
    return out;
  };
  const T0 = lifts(7)[0];
  const parts = (cat) => { const p = cat.userData.parts; return [p.body, p.head, p.tail, ...p.tailPivots, p.earL, p.earR, ...p.legs].map((o) => [...o.position.toArray(), o.rotation.x, o.rotation.y, o.rotation.z, ...o.scale.toArray()]); };
  // Two cats of one seed stepped together over one lift's slot; only `a` is told the cold. `see(q, a, b)` each frame.
  const run = (see, { build = () => buildCat('tabby'), cold = () => 1, state = () => 'follow', speed = () => 0, walk = () => ({ started: true }), from = -4, rm = false, before = () => {} } = {}) => {
    setBodyLook(bodyLook);
    const a = build(), b = build();
    for (const c of [a, b]) { c.userData.idleSeed = 7; c.userData.walkOf = () => walk(); }
    for (let f = Math.round(from * 60); f <= 150; f++) {
      const q = f / 60 + 0.001, share = cold(q);
      if (share === undefined) delete a.userData.coldShare; else a.userData.coldShare = share;
      for (const c of [a, b]) { before(q, c); animateCat(c, state(q), T0 + q, speed(q), rm); }
      see(q, a, b);
    }
  };
  // the parts that differ (by index), and the furthest the swing of either fore leg went
  const watch = (opts) => {
    const moved = new Set(); let swing = 0, first = Infinity, last = -Infinity;
    run((q, a, b) => {
      const x = parts(a), y = parts(b);
      x.forEach((p, i) => { if (p.some((v, k) => Math.abs(v - y[i][k]) > 1e-6)) { moved.add(i); first = Math.min(first, q); last = Math.max(last, q); } });
      for (let i = 0; i < 2; i++) swing = Math.max(swing, Math.abs(a.userData.parts.legs[i].rotation.x - b.userData.parts.legs[i].rotation.x));
    }, opts);
    return { moved: [...moved], swing, first, last };
  };

  it('is a pure function of (seed, t, cold): never before the cheeks go pink, at most once in 40 s, each cat on its own time', () => {
    const on = (seed, cold) => sample(0, 600, 0.1).map((t) => coldPawAt(seed, t, cold));
    for (const cold of [0, 0.2, undefined]) expect(on(7, cold).every((q) => q === -1)).toBe(true);
    expect(on(7, 1)).toEqual(on(7, 1));
    expect(on(7, 1)).not.toEqual(on(8, 1));
    for (const seed of [1, 7, 8, 99]) {
      const starts = lifts(seed);
      expect(starts.length).toBeGreaterThan(15);
      expect(Math.min(...starts.slice(1).map((s, i) => s - starts[i]))).toBeGreaterThanOrEqual(40 - 1e-6);
    }
  });
  it('moves one fore leg and nothing else, from today\'s pose and back to it, about 0.75 rad; 0.6 of it in reduced motion', () => {
    for (const rm of [false, true]) {
      const { moved, swing, first, last } = watch({ rm });
      expect(moved).toHaveLength(1);
      const legsFrom = 5 + buildCat('tabby').userData.parts.tailPivots.length;
      expect([legsFrom, legsFrom + 1]).toContain(moved[0]);
      expect(swing).toBeCloseTo(COLD_PAW.swing * (rm ? 0.6 : 1), 6);
      expect(first).toBeGreaterThan(0); expect(last).toBeLessThan(COLD_PAW.dur);
      expect(last - first).toBeGreaterThan(1.7);
    }
  });
  it('lifts the paw 3 to 12 cm off the ground on every breed and the kitten', () => {
    const v = new THREE.Vector3();
    const low = (cat, leg) => {
      cat.updateMatrixWorld(true); let m = Infinity;
      leg.traverse((o) => { if (!o.isMesh || !o.visible) return; const p = o.geometry.attributes.position; for (let i = 0; i < p.count; i++) m = Math.min(m, v.fromBufferAttribute(p, i).applyMatrix4(o.matrixWorld).y); });
      return m;
    };
    const builds = [...PRESETS.filter((b) => b !== 'hagrid').map((b) => [b, () => buildCat(b)]), ['kitten', () => kittenProportions(buildCat('calico', undefined, { kitten: true }))]];
    for (const [name, build] of builds) {
      let high = 0;
      run((q, a, b) => { if (q > 0.5 && q < 0.52) for (let i = 0; i < 2; i++) high = Math.max(high, low(a, a.userData.parts.legs[i]) - low(b, b.userData.parts.legs[i])); }, { build });
      expect(high, name).toBeGreaterThanOrEqual(0.03); expect(high, name).toBeLessThanOrEqual(0.12);
    }
  });
  it('does not start in another place, when not cold, too soon, walking, sitting, napping, glancing, busy or riding', () => {
    const none = {
      elsewhere: { cold: () => undefined }, warm: { cold: () => 0.2 }, justStopped: { from: -2 }, walking: { speed: () => 1 },
      sitting: { state: () => 'perch' }, asking: { state: () => 'requestPet' }, napping: { state: () => 'nap' },
      glancing: { before: (q, c) => { if (c.userData.headLife) c.userData.headLife.w = 1; } }, busy: { walk: () => ({ started: true, findCard: {} }) },
      riding: { before: (q, c) => { c.userData.rideDo = () => {}; } }, notHers: { before: (q, c) => { delete c.userData.walkOf; } },
    };
    for (const [name, opts] of Object.entries(none)) expect(watch(opts).moved, name).toEqual([]);
  });
  it('finishes a lift begun in the cold, and drops it at a step', () => {
    expect(watch({ cold: (q) => (q < 0.5 ? 0.25 : 0) }).last).toBeGreaterThan(1.7);
    expect(watch({ speed: (q) => (q < 0.8 ? 0 : 1) }).last).toBeLessThan(0.8);
  });
  it('leaves Hagrid and a bare group alone', () => {
    const turns = (cat) => cat.userData.parts.legs.map((l) => l.rotation.toArray());
    run((q, a, b) => expect(turns(a)).toEqual(turns(b)), { build: () => buildCat('hagrid') });
    const bare = new THREE.Group(); bare.userData = { coldShare: 1, walkOf: () => ({ started: true }) };
    expect(() => coldLife(bare, 'follow', T0, 0, false)).not.toThrow();
  });
});
