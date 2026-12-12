// pose() builds the state parameter object only for a state that needs it: the
// dispatch lives in poseState (cat/posestates.js) and follow never calls it.
// This proves the split changed no pose by running the same cats twice in one
// run: once through poseState, once through the if-chain pose() had inline
// before the split (written out below). Nothing is recorded: a number typed in
// from one machine does not hold on another (float bits differ between macOS and
// Linux), and the next change to any pose would break it.
import { describe, it, expect, vi } from 'vitest';
import { animateCat } from '../src/cat/animator.js';
import { buildCat } from '../src/cat/model.js';
import { readSource } from './helpers/readsrc.js';

const route = vi.hoisted(() => ({ inline: false, calls: /** @type {string[]} */ ([]) }));

vi.mock('../src/cat/posestates.js', async (importOriginal) => {
  const m = /** @type {any} */ (await importOriginal());
  const inline = (/** @type {any} */ P) => {
    const { state } = P;
    if (state === 'wade') { m.poseWade(P); return true; }
    if (state === 'swim') { m.poseSwim(P); return true; }
    if (state === 'shake') { m.poseShake(P); return true; }
    if (state === 'nap') { m.poseNap(P); return true; }
    if (state === 'stretch') { m.poseStretch(P); return true; }
    if (state === 'groom') { m.poseGroom(P); return true; }
    if (state === 'requestPet' || state === 'perch') { m.poseSit(P); return true; }
    if (state === 'sniff') { m.poseSniff(P); }
    if (state === 'stalk') { m.poseStalk(P); }
    if (state === 'pounce') { m.posePounce(P); return true; }
    if (state === 'scared') { m.poseScared(P); }
    if (state === 'cross') { m.poseCross(P); }
    if (state === 'swipe') { m.poseSwipe(P); return true; }
    if (state === 'backUp') { m.poseBackUp(P); return true; }
    if (state === 'rearUp') { m.poseRearUp(P); return true; }
    if (state === 'flinch') { m.poseFlinch(P); return true; }
    if (state === 'pinned') { m.posePinned(P); return true; }
    if (state === 'pinning') { m.posePinning(P); return true; }
    if (state === 'roll') { m.poseRoll(P); return true; }
    if (state === 'arch') { m.poseArch(P); }
    if (state === 'land') { m.poseLand(P); return true; }
    return false;
  };
  return {
    ...m,
    poseState: (/** @type {any} */ P) => {
      route.calls.push(P.state);
      return route.inline ? inline(P) : m.poseState(P);
    },
  };
});

const STATES = ['follow', 'wade', 'swim', 'shake', 'nap', 'stretch', 'groom', 'requestPet', 'perch', 'sniff', 'stalk', 'pounce', 'scared', 'cross', 'swipe', 'backUp', 'rearUp', 'flinch', 'pinned', 'pinning', 'roll', 'arch', 'land'];

/** Every object's position, rotation and scale after each of 300 frames of one state. */
function frames(/** @type {string} */ breed, /** @type {string} */ state) {
  const cat = buildCat(breed);
  const out = /** @type {number[]} */ ([]);
  for (let i = 0; i < 300; i++) {
    animateCat(cat, state, i * 0.033, [0, 0.05, 1.2, 3][i % 4], i % 7 === 0, 1);
    cat.traverse((o) => { out.push(o.position.x, o.position.y, o.position.z, o.rotation.x, o.rotation.y, o.rotation.z, o.scale.x, o.scale.y, o.scale.z); });
  }
  return out;
}

/** The first number that differs (-1: all the same bits), so a failure does not print 100,000 numbers. */
const firstDifference = (/** @type {number[]} */ a, /** @type {number[]} */ b) =>
  a.length !== b.length ? Math.min(a.length, b.length) : a.findIndex((v, i) => !Object.is(v, b[i]));

describe('pose() allocation split', () => {
  for (const breed of ['tabby', 'hagrid']) {
    it(`${breed}: every state poses bit for bit as the old inline dispatch did`, () => {
      for (const state of STATES) {
        route.inline = false;
        const split = frames(breed, state);
        route.inline = true;
        const before = frames(breed, state);
        route.inline = false;
        expect(split.length).toBeGreaterThan(0);
        expect(firstDifference(split, before), `${breed} ${state}`).toBe(-1);
      }
    });
  }

  it('follow never calls poseState; the other states do', () => {
    route.calls.length = 0;
    frames('tabby', 'follow');
    expect(route.calls).toEqual([]);
    frames('tabby', 'wade');
    expect(new Set(route.calls)).toEqual(new Set(['wade']));
  });

  it('skipping poseState for follow skips nothing: it reads only the state and answers false', async () => {
    const real = /** @type {any} */ (await vi.importActual('../src/cat/posestates.js'));
    const stateOnly = new Proxy({ state: 'follow' }, {
      get: (o, k) => { if (k !== 'state') throw new Error(`follow read P.${String(k)}`); return o.state; },
      set: () => { throw new Error('follow wrote to P'); },
    });
    expect(real.poseState(stateOnly)).toBe(false);
  });

  it('follow builds no parameter object: it is written inside the guarded call', () => {
    expect(readSource('src/cat/animator.js')).toMatch(/state !== 'follow' && poseState\(\{/);
  });
});
