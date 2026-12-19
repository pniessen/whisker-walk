import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import { buildCat } from '../src/cat/model.js';
import { CATALOG } from '../src/progression.js';
import { animateCat } from '../src/cat/animator.js';
import { LEGACY_BODY } from '../src/cat/torso.js';
import { PRESETS, STATES, STANDING, DRESSED, poseMeasure, meshCount } from './helpers/catfingerprint.js';
import { rowsIt } from './helpers/table.js';

// The old rig's pose heights and accessory mesh costs, recorded once before the reshape.
// Record with RECORD_BASELINE=1 (write-once: only if the files are missing).
const BASE_FILE = new URL('./fixtures/catpose-baseline.json', import.meta.url);
const DELTA_FILE = new URL('./fixtures/accessory-mesh-delta.json', import.meta.url);

if (process.env.RECORD_BASELINE) {
  if (!fs.existsSync(BASE_FILE)) {
    const out = {};
    for (const b of PRESETS) {
      out[b] = { legLift: buildCat(b).userData.base.legLift ?? 0 };
      for (const s of STATES) out[b][s] = poseMeasure(buildCat(b), s);
    }
    fs.writeFileSync(BASE_FILE, JSON.stringify(out, null, 1));
  }
  if (!fs.existsSync(DELTA_FILE)) {
    const bare = { collar: null, head: null, face: null, neck: null, body: null, back: null, feet: null };
    const base = meshCount(buildCat('tabby', bare));
    const out = {};
    for (const [id, a] of Object.entries(CATALOG.accessories)) out[id] = meshCount(buildCat('tabby', { ...bare, [a.slot]: id })) - base;
    fs.writeFileSync(DELTA_FILE, JSON.stringify(out, null, 1));
  }
}
const BASELINE = JSON.parse(fs.readFileSync(BASE_FILE, 'utf8'));
const ACCESSORY_DELTA = JSON.parse(fs.readFileSync(DELTA_FILE, 'utf8'));

describe('old-rig pose baseline', () => {
  it('covers every preset, state and accessory', () => {
    for (const b of PRESETS) {
      expect(typeof BASELINE[b].legLift).toBe('number');
      for (const s of STATES) expect(BASELINE[b][s].torsoMin).toBeGreaterThanOrEqual(BASELINE[b][s].min);
    }
    expect(Object.keys(ACCESSORY_DELTA)).toEqual(Object.keys(CATALOG.accessories));
  });
  it('only digit has a leg lift today', () => {
    for (const b of PRESETS) expect(BASELINE[b].legLift).toBeCloseTo(b === 'digit' ? 0.091 : 0, 6);
  });
});

// R1/R2 on the reshaped body, measured against the old rig's baseline.
// The body offset animator.js pose() gives this state (pounce + 0.02).
// 2026-11-15 (cat realism A7): the stretch left this table. It was bodyY + 0.04
// under a nose-up torso with the front paws in the air; it is now a play bow,
// the torso pitched nose-down onto its forearms, so its height is no longer
// the old pose's: its own check is below (the chest low over the ground, never in it).
const OLD_BODY_OFFSET = { pounce: 0.02 };
const rise = (b) => buildCat(b).userData.base.legLift - BASELINE[b].legLift;
describe('poses on the new body (R1, R2)', () => {
  rowsIt('every preset in every state', PRESETS.flatMap((b) => STATES.map((s) => [b, s])), (b, s) => {
    const now = poseMeasure(buildCat(b), s), was = BASELINE[b][s];
    expect(now.min).toBeGreaterThanOrEqual(-0.01);                         // R2: never in the ground
    expect(poseMeasure(buildCat(b, DRESSED), s).min).toBeGreaterThanOrEqual(-0.01);
    if (OLD_BODY_OFFSET[s] !== undefined) {
      // The old baseline's torsoMin here was its separate belly, which these poses never moved:
      // so R1 is measured on the body the old pose actually posed (old posed y + the added lift).
      const cat = buildCat(b); animateCat(cat, s, 1.3, 0, false);
      const oldY = LEGACY_BODY.CENTRE[1] + BASELINE[b].legLift + OLD_BODY_OFFSET[s];
      expect(Math.abs(cat.userData.parts.body.position.y - (oldY + rise(b)))).toBeLessThanOrEqual(0.02);
    } else if (s === 'stretch') {
      // 2026-11-15 (cat realism A7): the play bow's chest is down by the ground
      // (2.5-4.5 cm over it on every preset), never in it and never left up in the air.
      expect(now.torsoMin).toBeGreaterThanOrEqual(0);
      expect(now.torsoMin).toBeLessThanOrEqual(0.06);
    } else if (STANDING.includes(s)) {
      expect(Math.abs(now.torsoMin - (was.torsoMin + rise(b)))).toBeLessThanOrEqual(0.02); // R1
    } else if (s === 'requestPet' || s === 'perch') {
      // polish-sit (2026-11-02): the upright sit rests the nose-up torso's
      // rump ON the ground (0.0002 above it, torso.js POSE_FIT), where the
      // old rig's nose-down sit held its belly 2.46 cm up, so the band
      // below (no lower than the old one less 1 cm) no longer holds: the rump
      // is on the ground, never in it, never hovering over it.
      expect(now.torsoMin).toBeGreaterThanOrEqual(-0.01);
      expect(now.torsoMin).toBeLessThanOrEqual(0.03);
    } else if (s === 'nap') {
      // 2026-11-16 (cat realism B11): the nap is a loaf, its belly resting
      // ON the ground (0.2-0.8 cm over it, torso.js NAP.drop), where the old
      // rig's squashed crouch held it 6 cm up, so the band below (no lower
      // than the old one less 1 cm) no longer holds, as for the sit.
      expect(now.torsoMin).toBeGreaterThanOrEqual(0);
      expect(now.torsoMin).toBeLessThanOrEqual(0.03);
    } else {
      expect(now.torsoMin).toBeGreaterThanOrEqual(Math.max(was.torsoMin - 0.01, -0.01));
      expect(now.torsoMin).toBeLessThanOrEqual(Math.max(was.torsoMin, 0) + 0.02);
    }
  });
});

// The sitting cat that asks to be petted (cat motion, src/cat/askpet.js): her head tilts and one forepaw lifts, look only.
describe('the cat that asks to be petted', async () => {
  const THREE = await import('three');
  const { setBodyLook } = await import('../src/cat/animator.js');
  const { askPet } = await import('../src/cat/askpet.js');
  const TS = Array.from({ length: 1200 }, (_, i) => i * 0.05);
  const fixed = (cat) => { const p = cat.userData.parts; return [p.body, p.legs[2], p.legs[3], p.tail].flatMap((o) => [...o.position.toArray(), ...o.rotation.toArray().slice(0, 3)]); };
  const frames = (breed, state, seed, reduced, ask) => {
    setBodyLook(ask ? (c, s, t, m, r) => askPet(c, s, t, r) : null);
    const cat = buildCat(breed); cat.userData.idleSeed = seed;
    const p = cat.userData.parts, box = new THREE.Box3();
    const out = TS.map((t) => {
      animateCat(cat, state, t, 0, reduced); cat.updateMatrixWorld(true);
      const foot = [0, 1].map((i) => box.setFromObject(p.legs[i], true).min.y / cat.scale.x);
      return { head: p.head.rotation.toArray().slice(0, 3), foot, fixed: fixed(cat), all: [...p.head.rotation.toArray().slice(0, 3), ...p.head.position.toArray(), ...p.legs[0].position.toArray(), ...p.legs[1].position.toArray(), p.legs[0].rotation.x, p.legs[1].rotation.x, ...p.tail.rotation.toArray().slice(0, 3)] };
    });
    setBodyLook(null);
    return out;
  };
  const lifted = (now, was) => now.map((f, i) => f.foot.some((y, k) => y - was[i].foot[k] > 0.004));
  const was = frames('tabby', 'requestPet', 5, false, false), now = frames('tabby', 'requestPet', 5, false, true);

  it('tilts the head within 0.3 rad of today\'s and lifts a paw at most 6 cm, setting it down again', () => {
    let tilts = 0;
    now.forEach((f, i) => {
      for (let k = 0; k < 3; k++) expect(Math.abs(f.head[k] - was[i].head[k])).toBeLessThanOrEqual(0.3);
      if (f.head.some((v, k) => Math.abs(v - was[i].head[k]) > 0.02)) tilts++;
      f.foot.forEach((y, k) => { expect(y - was[i].foot[k]).toBeLessThanOrEqual(0.06); expect(y).toBeGreaterThanOrEqual(-0.01); });
    });
    expect(tilts).toBeGreaterThan(20);
    const up = lifted(now, was);
    expect(up.filter(Boolean).length).toBeGreaterThan(10);
    now.forEach((f, i) => { if (!up[i]) f.foot.forEach((y, k) => expect(Math.abs(y - was[i].foot[k])).toBeLessThanOrEqual(0.004)); });
  });
  it('never moves the body, the hips or the tail root', () => {
    now.forEach((f, i) => expect(f.fixed).toEqual(was[i].fixed));
  });
  it('lifts on different frames for cats with different seeds', () => {
    const other = frames('tabby', 'requestPet', 6, false, true);
    expect(lifted(other, was)).not.toEqual(lifted(now, was));
  });
  it('leaves the perch, Hagrid and reduced motion exactly as today\'s sit', () => {
    expect(frames('tabby', 'perch', 5, false, true)).toEqual(frames('tabby', 'perch', 5, false, false));
    expect(frames('hagrid', 'requestPet', 5, false, true)).toEqual(frames('hagrid', 'requestPet', 5, false, false));
    expect(frames('tabby', 'requestPet', 5, true, true)).toEqual(frames('tabby', 'requestPet', 5, true, false));
  });
});

// The grooming cycle (cat motion round 11, build 1; look only): a realistic rhythm of quick licks,
// pause, paw wipe over the ear, longer lick and head shake, 6-8 second cycle, seeded per cat.
describe('the grooming cycle (src/cat/groomcycle.js)', async () => {
  const { GROOM_CYCLE } = await import('../src/cat/groomcycle.js');
  const frames = (breed, seed, reduced) => {
    const cat = buildCat(breed); cat.userData.idleSeed = seed;
    const TS = Array.from({ length: 400 }, (_, i) => i * 0.05); // 20 s to cover ~3 cycles
    const p = cat.userData.parts;
    const out = TS.map((t) => {
      animateCat(cat, 'groom', t, 0, reduced); cat.updateMatrixWorld(true);
      return {
        t,
        headY: p.head.position.y,
        bodyX: p.body.position.x,
        earLx: p.earL.rotation.x,
        groupX: cat.position.x,
        groupY: cat.position.y,
        groupZ: cat.position.z,
        groupRx: cat.rotation.x,
        groupRy: cat.rotation.y,
        groupRz: cat.rotation.z,
      };
    });
    return out;
  };

  it('the cycle is a pure function of (seed, time) with period 7 seconds', () => {
    const seed5 = frames('tabby', 5, false);
    const period = GROOM_CYCLE.period;
    // After exactly one period, motion should return to nearly the same values
    for (let i = 0; i < 100; i++) {
      const t1 = seed5[i];
      const t2 = seed5[Math.min(i + Math.round(period / 0.05), seed5.length - 1)];
      if (t2.t < t1.t + period + 0.5) {
        expect(Math.abs(t2.headY - t1.headY)).toBeLessThan(0.005); // cycle repeats
      }
    }
  });

  it('two seeds produce the same cycle period (deterministic)', () => {
    const seed5 = frames('tabby', 5, false);
    const seed6 = frames('tabby', 6, false);
    // Both seeds should produce the same cycle, just phase-shifted
    // Check that cycle period is consistent by measuring when motion returns to initial state
    const startHead5 = seed5[0].headY;
    const startHead6 = seed6[0].headY;
    // After exactly 7 seconds (140 frames at 0.05s intervals), motion should return to start
    const idx140 = Math.round(7 / 0.05);
    if (idx140 < seed5.length) {
      expect(Math.abs(seed5[idx140].headY - startHead5)).toBeLessThan(0.005);
      expect(Math.abs(seed6[idx140].headY - startHead6)).toBeLessThan(0.005);
    }
  });

  it('never moves the group (position and rotation stay at identity)', () => {
    const seed5 = frames('tabby', 5, false);
    seed5.forEach((f) => {
      expect(f.groupX).toBe(0);
      expect(f.groupY).toBe(0);
      expect(f.groupZ).toBe(0);
      expect(f.groupRx).toBe(0);
      expect(f.groupRy).toBe(0);
      expect(f.groupRz).toBe(0);
    });
  });

  it('leaves Hagrid (non-folding) exactly as today\'s groom', () => {
    const hagrid5 = frames('hagrid', 5, false);
    const hagrid6 = frames('hagrid', 6, false);
    // Hagrid uses the old simple sine, so seed should not affect motion
    hagrid5.forEach((f, i) => {
      expect(hagrid6[i].headY).toBeCloseTo(f.headY, 10);
      expect(hagrid6[i].bodyX).toBeCloseTo(f.bodyX, 10);
    });
  });

  it('reduced motion keeps the old simple sine (seed does not affect motion)', () => {
    const reduced5 = frames('tabby', 5, true);
    const reduced6 = frames('tabby', 6, true);
    // With reduced motion, seed should not affect the simple sine motion
    reduced5.slice(0, 100).forEach((f, i) => {
      expect(reduced6[i].headY).toBeCloseTo(f.headY, 10);
      expect(reduced6[i].bodyX).toBeCloseTo(f.bodyX, 10);
    });
  });
});

// The belly-flat sploot (cat motion round 8, src/cat/sploot.js): she lies flat on her belly, hind legs stretched out behind. Every breed in every
// kit: no part of her ever goes under the ground (her lowest vertex, every 0.1 s of a whole sploot, with the idle's breathing on), and no sploot at
// all while a pack is worn.
describe('the sploot stays on the ground (cat/sploot.js)', async () => {
  const { setBodyLook, setIdleLife } = await import('../src/cat/animator.js');
  const { bodyLook } = await import('../src/cat/catlife.js');
  const { installIdleLife } = await import('../src/cat/idlelife.js');
  const { ownCat, drive, lowestY } = await import('./helpers/sploot.js');
  const KITS = { bare: {}, cape: { body: 'cape' }, hat: { head: 'tophat' }, backpack: { back: 'backpack' }, all: { head: 'tophat', neck: 'scarf', face: 'glasses', body: 'cape' } };
  rowsIt('every breed in every kit', PRESETS.flatMap((b) => Object.keys(KITS).map((k) => [b, k])), (b, k) => {
    setBodyLook(bodyLook); installIdleLife();
    try {
      const cat = ownCat(() => buildCat(b, { ...KITS[k] }));
      let on = 0, low = Infinity;
      drive(cat, { dt: 1 / 30 }, ({ r, k: n }) => { if (r?.on) { on++; if (n % 3 === 0) low = Math.min(low, lowestY(cat)); } });
      if (k === 'backpack') expect(on).toBe(0); // a pack's straps would lie under her belly
      else if (k === 'bare') expect(on / 30).toBeGreaterThan(4); // about 5 s
      if (on) expect(low).toBeGreaterThanOrEqual(0);
    } finally { setBodyLook(null); setIdleLife(null, (c, t) => t); }
  });
});
