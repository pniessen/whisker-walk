import { describe, it, expect, vi } from 'vitest';
import { animateCat } from '../src/cat/animator.js';
import { buildCat } from '../src/cat/model.js';
import * as THREE from 'three';
import { createHash } from 'node:crypto';
import { readdirSync, readFileSync } from 'node:fs';
import { readSource } from './helpers/readsrc.js';
import { SALTS } from '../src/cat/salts.js';
import { triangles, PRESETS } from './helpers/catfingerprint.js';
import { SCRATCH } from '../src/cat/sitscratch.js';
import { IDLE, slotEvent, drift, idleClock, installIdleLife } from '../src/cat/idlelife.js';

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
      breath: 11, blink: 23, earL: 37, earR: 41, glance: 53, curl: 67, root: 71, twitch: 83, shift: 97, rate: 101, sneeze: 109, scratch: 150,
      askTilt: 131, askPaw: 137, tailSwish: 211, tailFlick: 212, headGlance: 227, headRollDrift: 228,
      watchTip: 320, watchTipDrift: 321, // added with the watching tail tip
      lick: 333, // added with the lip-lick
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
