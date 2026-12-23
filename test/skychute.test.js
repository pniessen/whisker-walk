// The parachute's pure rules (src/world/skychute.js): every input ends on a safe spot, at every frame length; the rings can all be reached; nobody is stuck.
import { describe, it, expect, vi } from 'vitest';
import { CHUTE, RINGS, DRIFT_FROM, startJump, startUp, startDown, stepChute, foldChute, chooseSpot, circleOf, nominalAt, columnAt, padLanding } from '../src/world/skychute.js';
import { TARGET, SAFE_SPOTS, STEP, ARRIVE_C, PAD_C, onCloudC } from '../src/world/skychuteplan.js';
import { islandAt, ISLANDS, SKYREACH_COLLIDERS } from '../src/world/skyreachplan.js';

/** A small seeded random number (mulberry32). @param {number} a */
const rng = (a) => () => { a |= 0; a = (a + 0x6d2b79f5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
const DTS = [1 / 240, 1 / 120, 1 / 60, 1 / 45, 1 / 30, 0.05, 0.12, 0.3, 0.49];

/** Well inside an island's grass (not on its rim) and clear of every collider. @param {{ x: number, z: number }} p */
function safe(p) {
  const isl = islandAt(p.x, p.z);
  if (!isl) return false;
  const e = ((p.x - isl.x) / isl.rx) ** 2 + ((p.z - isl.z) / isl.rz) ** 2;
  return e < 0.8 && SKYREACH_COLLIDERS.every((c) => Math.hypot(p.x - c.x, p.z - c.z) > c.r + 0.5);
}

/** Run one jump to its end. @param {number} dt @param {(st: any, i: number) => any} aim @param {{ fold?: (i: number) => boolean, taken?: any[], jitter?: () => number }} [o] */
function run(dt, aim, o = {}) {
  const st = startJump(STEP.x, STEP.z, {});
  /** @type {string[]} */ const ev = [];
  let i = 0, ymin = Infinity, prevY = st.y;
  let rose = 0;
  while (st.phase !== 'done' && i < 200000) {
    if (o.fold?.(i)) foldChute(st);
    const d = o.jitter ? dt * (0.5 + o.jitter()) : dt;
    ev.push(...stepChute(st, d, aim(st, i), o.taken ?? []));
    if (st.phase === 'drift' && st.y > prevY + 1e-9) rose++;
    prevY = st.y; ymin = Math.min(ymin, st.y); i++;
  }
  return { st, ev, i, ymin, rose };
}

describe('the parachute: every steering input lands her on a safe spot', () => {
  it('the safe spots and the whole target are well inside the grass, clear of the rims and posts', () => {
    for (const p of SAFE_SPOTS) expect(safe(p), JSON.stringify(p)).toBe(true);
    for (let a = 0; a < Math.PI * 2; a += 0.2) expect(safe({ x: TARGET.x + Math.cos(a) * 1.8, z: TARGET.z + Math.sin(a) * 1.8 })).toBe(true);
    expect(safe(padLanding())).toBe(true);
  });

  it('thousands of seeded runs over every frame length end on a safe spot, at height 0, never rising in the drift', () => {
    const r = rng(7);
    let n = 0;
    for (const dt of DTS) {
      for (let k = 0; k < 260; k++) {
        const seed = r() * 1000;
        const kind = k % 5;
        const aim = kind === 0 ? () => null
          : kind === 1 ? () => ({ x: Math.cos(seed), z: Math.sin(seed) }) // one steady push
          : kind === 2 ? (/** @type {any} */ _s, /** @type {number} */ i) => ({ x: Math.cos(seed + i * 0.05), z: Math.sin(seed * 3 + i * 0.03) }) // round and round
          : kind === 3 ? () => ({ x: r() * 2 - 1, z: r() * 2 - 1 }) // mashing
          : () => ({ x: Math.cos(seed) * 9, z: Math.sin(seed) * 9 }); // an over-long stick
        const { st, ev, ymin, rose } = run(dt, aim, { fold: (i) => i % 37 === 3, jitter: k % 2 ? r : undefined });
        expect(st.phase).toBe('done');
        expect(st.y).toBe(0);
        expect(ymin).toBeGreaterThanOrEqual(0);
        expect(rose).toBe(0);
        expect(safe(st), `dt ${dt} kind ${kind} at ${st.x},${st.z}`).toBe(true);
        expect(ev.filter((e) => e === 'land').length).toBe(1);
        expect(ev.filter((e) => e === 'out').length).toBe(1);
        n++;
      }
    }
    expect(n).toBeGreaterThan(2000);
  });

  it('the stick stays inside the column; the column narrows, never widens', () => {
    let w = Infinity;
    for (let s = 0; s <= CHUTE.driftSec; s += 0.1) { const c = columnAt(s); expect(c).toBeLessThanOrEqual(w + 1e-9); w = c; }
    expect(columnAt(0)).toBeCloseTo(CHUTE.colWide);
    expect(columnAt(CHUTE.driftSec)).toBeCloseTo(CHUTE.colNarrow);
    const st = startJump(STEP.x, STEP.z, {});
    for (let i = 0; i < 2000 && st.phase !== 'done'; i++) {
      stepChute(st, 1 / 60, { x: 0, z: 1 });
      if (st.phase === 'drift' && !st.locked) expect(Math.hypot(st.ox, st.oz)).toBeLessThanOrEqual(columnAt(st.s) + 1e-6);
    }
  });

  it('the drift lasts about 15 to 20 seconds; the canopy pops about a second after the leap', () => {
    const st = startJump(STEP.x, STEP.z, {});
    let t = 0, pop = -1, land = -1;
    while (st.phase !== 'done') { const ev = stepChute(st, 1 / 60, null); t += 1 / 60; if (ev.includes('pop')) pop = t; if (ev.includes('land')) land = t; }
    expect(pop).toBeGreaterThan(0.9);
    expect(pop).toBeLessThan(2.2);
    expect(land - pop).toBeGreaterThanOrEqual(15);
    expect(land - pop).toBeLessThanOrEqual(20);
  });

  it('she clears the cloud before she sinks below it', () => {
    expect(onCloudC(DRIFT_FROM.x, DRIFT_FROM.z)).toBe(false);
    for (let s = 0; s < CHUTE.driftSec; s += 0.1) { const n = nominalAt(s); if (n.y < 30) expect(Math.hypot(n.x - 21, n.z + 8)).toBeGreaterThan(4.5 + 1); }
  });

  it('a landing never takes the spot of the other cat', () => {
    const r = rng(11);
    for (let k = 0; k < 400; k++) {
      const other = SAFE_SPOTS[k % SAFE_SPOTS.length];
      const o2 = { x: TARGET.x + (r() - 0.5) * 3, z: TARGET.z + (r() - 0.5) * 3 };
      const { st } = run([1 / 60, 1 / 30, 0.05, 0.3][k % 4], () => ({ x: r() * 2 - 1, z: r() * 2 - 1 }), { taken: [other, o2] });
      expect(Math.hypot(st.x - other.x, st.z - other.z)).toBeGreaterThanOrEqual(CHUTE.free - 1e-9);
      expect(Math.hypot(st.x - o2.x, st.z - o2.z)).toBeGreaterThanOrEqual(CHUTE.free - 1e-9);
      expect(safe(st)).toBe(true);
    }
  });

  it('chooseSpot always returns a safe spot, whatever the offset', () => {
    const r = rng(3);
    for (let k = 0; k < 2000; k++) {
      const st = startJump(STEP.x, STEP.z, {});
      st.s = 13; st.ox = (r() - 0.5) * 12; st.oz = (r() - 0.5) * 12;
      expect(safe(chooseSpot(st, [{ x: TARGET.x, z: TARGET.z }]))).toBe(true);
    }
  });
});

describe('the rings on the way down', () => {
  it('there are six, all above the islands\' grass height and along the way', () => {
    expect(RINGS.length).toBe(6);
    for (const r of RINGS) expect(r.y).toBeGreaterThan(5);
  });

  it('a cat steering for the next ring passes through all six, at every frame length', () => {
    for (const dt of DTS.slice(0, 7)) {
      const aim = (/** @type {any} */ st) => {
        const i = st.rings.indexOf(false);
        if (i < 0 || st.phase !== 'drift') return null;
        const r = RINGS[i], n = nominalAt(r.s);
        const dx = r.x - n.x - st.ox, dz = r.z - n.z - st.oz, l = Math.hypot(dx, dz);
        return l < 0.05 ? null : { x: dx / Math.max(l, 0.4), z: dz / Math.max(l, 0.4) };
      };
      const { st, ev } = run(dt, aim);
      expect(st.rings.every(Boolean), `dt ${dt}: ${ev.join(' ')}`).toBe(true);
      expect(ev.filter((e) => e.startsWith('ring:')).length).toBe(6);
    }
  });

  it('each ring chimes once only', () => {
    const { ev } = run(1 / 60, () => null);
    const rings = ev.filter((e) => e.startsWith('ring:'));
    expect(new Set(rings).size).toBe(rings.length);
  });
});

describe('the target cushion', () => {
  it('a drift with no steering lands in the middle circle', () => {
    const { st } = run(1 / 60, () => null);
    expect(circleOf(st)).toBe(0);
  });
  it('circles: 0 in the middle, 2 at the edge, -1 off it', () => {
    expect(circleOf(TARGET)).toBe(0);
    expect(circleOf({ x: TARGET.x + 1, z: TARGET.z })).toBe(1);
    expect(circleOf({ x: TARGET.x + 1.5, z: TARGET.z })).toBe(2);
    expect(circleOf({ x: TARGET.x + 3, z: TARGET.z })).toBe(-1);
  });
});

describe('the swoop', () => {
  it('folding runs the drift faster, then the canopy opens again', () => {
    const st = startJump(STEP.x, STEP.z, {});
    while (st.phase !== 'drift') stepChute(st, 1 / 60, null);
    for (let i = 0; i < 60; i++) stepChute(st, 1 / 60, null);
    const s0 = st.s;
    expect(foldChute(st)).toBe(true);
    expect(foldChute(st)).toBe(false); // not twice at once
    const ev = [];
    for (let i = 0; i < 60; i++) ev.push(...stepChute(st, 1 / 60, null));
    expect(st.s - s0).toBeGreaterThan(1.8);
    expect(st.open).toBeLessThan(0.5);
    for (let i = 0; i < 30; i++) ev.push(...stepChute(st, 1 / 60, null));
    expect(ev).toContain('open');
    expect(st.open).toBe(1);
  });
  it('no swoop once the landing is near', () => {
    const st = startJump(STEP.x, STEP.z, {});
    while (st.phase === 'run' || st.phase === 'leap' || st.s < CHUTE.driftSec - CHUTE.lockLeft - 1) stepChute(st, 1 / 60, null);
    expect(foldChute(st)).toBe(false);
  });
});

describe('never stuck: hitches, pauses, reduced motion and bad frames', () => {
  it('the spiral up arrives on the cloud and the spiral down arrives by pad C, at every frame length', () => {
    for (const dt of DTS) {
      const up = startUp(PAD_C.x, PAD_C.z);
      let i = 0;
      while (up.phase !== 'done' && i++ < 10000) stepChute(up, dt);
      expect([up.x, up.z, up.y]).toEqual([ARRIVE_C.x, ARRIVE_C.z, 30]);
      const dn = startDown(18.6, -10);
      i = 0;
      while (dn.phase !== 'done' && i++ < 10000) stepChute(dn, dt);
      expect(dn.y).toBe(0);
      expect(safe(dn)).toBe(true);
    }
  });
  it('the spiral up takes about six seconds and only rises', () => {
    const up = startUp(PAD_C.x, PAD_C.z);
    let t = 0, y = 0;
    while (up.phase !== 'done') { stepChute(up, 1 / 60); t += 1 / 60; expect(up.y).toBeGreaterThanOrEqual(y - 1e-9); y = up.y; }
    expect(t).toBeGreaterThan(5.5);
    expect(t).toBeLessThan(6.5);
  });
  it('a long frame (a hidden tab) places her on her landing, with the land and out events', () => {
    for (const at of [0, 10, 70, 400, 900]) {
      const st = startJump(STEP.x, STEP.z, {});
      for (let i = 0; i < at && st.phase !== 'done'; i++) stepChute(st, 1 / 60, { x: 0, z: 1 });
      const ev = stepChute(st, 3, null);
      expect(st.phase).toBe('done');
      expect(ev).toContain('out');
      expect(safe(st)).toBe(true);
    }
  });
  it('NaN, Infinity and negative frames count as no time', () => {
    const st = startJump(STEP.x, STEP.z, {});
    for (let i = 0; i < 100; i++) stepChute(st, 1 / 60, null);
    const snap = JSON.stringify(st);
    stepChute(st, NaN, null); stepChute(st, -1, null); stepChute(st, Infinity, null); stepChute(st, undefined, null);
    expect(JSON.stringify(st)).toBe(snap);
    stepChute(st, 1 / 60, { x: NaN, z: 1 });
    expect(Number.isFinite(st.x) && Number.isFinite(st.z) && Number.isFinite(st.y)).toBe(true);
  });
  it('a pause (no frames at all) resumes where she was', () => {
    const st = startJump(STEP.x, STEP.z, {});
    for (let i = 0; i < 200; i++) stepChute(st, 1 / 60, null);
    const { x, y, z } = st;
    stepChute(st, 0, null);
    expect([st.x, st.y, st.z]).toEqual([x, y, z]);
  });
  it('reduced motion places her at once: on the cloud, by the pad, or on the landing', () => {
    const up = startUp(PAD_C.x, PAD_C.z, { reduced: true });
    expect(stepChute(up, 1 / 60)).toContain('arrive');
    expect(up.y).toBe(30);
    const dn = startDown(18.6, -10, { reduced: true });
    stepChute(dn, 1 / 60);
    expect(dn.y).toBe(0);
    const j = startJump(STEP.x, STEP.z, { reduced: true });
    const ev = stepChute(j, 1 / 60, null);
    expect(ev).toEqual(['land', 'out']);
    expect(circleOf(j)).toBe(0);
  });
  it('the islands are the two the plan says', () => expect(ISLANDS.length).toBe(2));
});

describe('the switch (src/skychuteflag.js): on for everyone since 2026-12-23', () => {
  it('is on in a browser address (no value, =1), off only with ?skychute=0, a forced value wins, off with no address bar', async () => {
    const { skychuteOn, setSkychute } = await import('../src/skychuteflag.js');
    const at = (/** @type {string} */ q) => { vi.stubGlobal('location', { search: q }); return skychuteOn(); };
    try {
      expect(at('')).toBe(true); expect(at('?other=1')).toBe(true);
      expect(at('?skychute=0')).toBe(false); expect(at('?skychute=1')).toBe(true);
      setSkychute(false); expect(at('?skychute=1')).toBe(false);
      setSkychute(true); expect(at('?skychute=0')).toBe(true);
    } finally { setSkychute(null); vi.unstubAllGlobals(); }
    expect(skychuteOn()).toBe(false);
  });
});
