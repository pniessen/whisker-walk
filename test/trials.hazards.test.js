// The skill trials' live hazards, their props and the soft tumble (src/trials/hazards.js, roofsprops.js,
// lighthouseprops.js, tumble.js; docs/superpowers/specs/2026-12-03-skill-trials-design.md §3.4, §3.5, §5, §6.5, §6.6;
// the plan's Task 7 and Review Focus #4). Headless three.js: real scenes, no renderer.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createHazards, phaseProgress, HIT_BAND, BURST_TIME } from '../src/trials/hazards.js';
import { createTumble, TUMBLE_TIME, TUMBLE_TIME_REDUCED } from '../src/trials/tumble.js';
import { TOWER as PROPS_TOWER, RAIL, LIGHTHOUSE_SEAWARD } from '../src/trials/lighthouseprops.js';
import { sleeperSill, washingLine } from '../src/trials/roofsprops.js';
import { hazardPhase } from '../src/trials/core.js';
import { LONG_LEAP_ROOFS } from '../src/trials/longleap-roofs.js';
import { LONG_LEAP_LIGHTHOUSE } from '../src/trials/longleap-lighthouse.js';
import { lighthouseArea, TOWER, GALLERY_Y, GALLERY_RAIL, PLATEAU_Y, PINNACLE } from '../src/world/lighthouseplan.js';
import { roofsArea, LEVELS } from '../src/world/roofsplan.js';
import { FLAT_GROUND } from '../src/ground.js';

const COURSES = [LONG_LEAP_ROOFS, LONG_LEAP_LIGHTHOUSE];
const ALL = COURSES.flatMap((c) => c.hazards.map((h) => ({ course: c, h })));
const specOf = (course, id) => /** @type {import('../src/types/trials.js').HazardSpec} */ (course.hazards.find((h) => h.id === id));

// The first run of `phase` in the hazard's cycle: [start, end) in seconds of attempt time, found by scanning.
function runOf(h, phase, from = 0) {
  const step = 0.002;
  let t = from;
  const end = from + 3 * h.rhythm.period;
  while (t < end && hazardPhase(h.rhythm, t) === phase) t += step; // not mid-run at `from`
  while (t < end && hazardPhase(h.rhythm, t) !== phase) t += step;
  const start = t;
  while (t < end && hazardPhase(h.rhythm, t) === phase) t += step;
  return [start, t];
}
const mid = (h, phase) => { const [a, b] = runOf(h, phase); return (a + b) / 2; };

/** @param {import('../src/types/trials.js').Course} course @param {Record<string, unknown>} [opts] */
function make(course, opts = {}) {
  const scene = new THREE.Scene();
  /** @type {{ name: string, t: number }[]} */
  const calls = [];
  let now = 0;
  const rec = (name) => () => { calls.push({ name, t: now }); };
  const audio = { zoomWind: rec('zoomWind'), trill: rec('trill'), waterSplash: rec('waterSplash'), pounceWhoosh: rec('pounceWhoosh') };
  const hz = createHazards(course, { scene, audio, reducedMotion: false, ...opts });
  return { scene, hz, calls, at: (t) => { now = t; hz.update(t); } };
}
// One course holding only the one hazard, so its tells and sounds are its own.
const alone = (course, h) => ({ ...course, hazards: [h] });

// For each hazard: a frame on which it hits her while active (her position, the hop, the crossing, the speed).
const HITS = {
  washing: { cat: { x: 9.25, y: 4.2, z: 18 }, hop: { id: 'return-8-east', kind: 'leap', s: 0.5, x0: 8.1, z0: 18, x1: 10.4, z1: 18 }, crossing: null },
  sleeper: { cat: { x: 17, y: LEVELS.OUTRIGGER, z: 12.8 }, hop: null, crossing: null },
  flock: { cat: { x: 14.25, y: 4.1, z: 18 }, hop: { id: 'return-9-east', kind: 'leap', s: 0.5, x0: 13.1, z0: 18, x1: 15.4, z1: 18 }, crossing: null },
  wind: { cat: { x: -26.206, y: GALLERY_Y + 0.8, z: -19.106 }, hop: null, crossing: 'rail-walk', ctx: { speed: 1 } },
  wave: { cat: { x: -42.5, y: PLATEAU_Y, z: -12 }, hop: null, crossing: null },
  gulls: { cat: { x: -41.2, y: 6.6, z: -12 }, hop: { id: 'leap-pinnacle-back', kind: 'leap', s: 0.4, x0: -42.5, z0: -12, x1: -39.65, z1: -12 }, crossing: null },
};
const hitAt = (hz, id, over = {}) => { const f = { ...HITS[id], ...over }; return hz.hits(f.cat, f.hop, f.crossing, f.ctx); };

// Every mesh's world matrix under a prop, as one list: how a prop's pose is compared between two moments.
function poseOf(root) {
  root.updateMatrixWorld(true);
  const out = [];
  root.traverse((o) => { out.push(...o.matrixWorld.elements); if (o.material && 'opacity' in o.material) out.push(o.material.opacity); });
  return out;
}
// the sum of every number's change: a pose (an eye opening) counts the same in both, a motion counts by its size
const poseDelta = (a, b) => a.reduce((m, v, i) => m + Math.abs(v - b[i]), 0);

describe('phaseProgress agrees with hazardPhase', () => {
  it('gives the same phase at every moment, and a progress within it from 0 to 1', () => {
    for (const { h } of ALL) {
      for (let t = -3; t < 3 * h.rhythm.period; t += 0.037) {
        const p = phaseProgress(h.rhythm, t);
        expect(p.phase).toBe(hazardPhase(h.rhythm, t));
        expect(p.u).toBeGreaterThanOrEqual(0);
        expect(p.u).toBeLessThan(1);
      }
    }
  });
});

describe('each hazard hits only in its window and only under its condition', () => {
  for (const { course, h } of ALL) {
    it(`${h.id}: hits while active, never while idle or in its tell`, () => {
      const { hz, at } = make(alone(course, h));
      at(mid(h, 'idle'));
      expect(hitAt(hz, h.id)).toBe(null);
      at(mid(h, 'tell'));
      expect(hitAt(hz, h.id)).toBe(null);
      at(mid(h, 'active'));
      expect(hitAt(hz, h.id)).toBe(h.id);
      hz.dispose();
    });
  }

  it('washing: only on its own gap, and only in the middle of the leap (s 0.2 to 0.8)', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'washing');
    const { hz, at } = make(alone(LONG_LEAP_ROOFS, h));
    at(mid(h, 'active'));
    const hop = HITS.washing.hop;
    expect(hitAt(hz, 'washing', { hop: { ...hop, s: 0.2 } })).toBe('washing');
    expect(hitAt(hz, 'washing', { hop: { ...hop, s: 0.8 } })).toBe('washing');
    expect(hitAt(hz, 'washing', { hop: { ...hop, s: 0.1 } })).toBe(null);
    expect(hitAt(hz, 'washing', { hop: { ...hop, s: 0.9 } })).toBe(null);
    expect(hitAt(hz, 'washing', { hop: { ...hop, id: 'return-9-east' } })).toBe(null);
    expect(hitAt(hz, 'washing', { hop: null })).toBe(null);
  });

  it('sleeper: only within its radius, and only near its height', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'sleeper');
    const { hz, at } = make(alone(LONG_LEAP_ROOFS, h));
    at(mid(h, 'active'));
    expect(hitAt(hz, 'sleeper', { cat: { x: 15, y: LEVELS.OUTRIGGER, z: 15.5 } })).toBe(null); // across out-10, 4.7 m off
    expect(hitAt(hz, 'sleeper', { cat: { x: h.at.x, y: h.at.y - HIT_BAND - 0.5, z: h.at.z + 0.3 } })).toBe(null); // the yard below
    expect(hitAt(hz, 'sleeper', { cat: { x: 17, y: LEVELS.FLAT, z: 11.2 } })).toBe('sleeper'); // the terrace, beside the sill
  });

  it('flock: a burst in its own window knocks her off only mid-hop, and only on a hop to or from beside them', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'flock');
    const { hz, at } = make(alone(LONG_LEAP_ROOFS, h));
    at(mid(h, 'active'));
    expect(hitAt(hz, 'flock', { hop: null, cat: { x: 15.4, y: 3.6, z: 18 } })).toBe(null); // standing beside them
    expect(hitAt(hz, 'flock', { hop: { ...HITS.flock.hop, s: 0 } })).toBe(null); // still in the crouch
    expect(hitAt(hz, 'flock', { cat: { x: 4.25, y: 4.1, z: 18 }, hop: { id: 'return-7-east', kind: 'leap', s: 0.5, x0: 3.1, z0: 18, x1: 5.4, z1: 18 } })).toBe(null); // far off
  });

  it('flock: landing beside them makes them burst, and leaping again before they settle knocks her off', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'flock');
    const { hz, at, calls } = make(alone(LONG_LEAP_ROOFS, h));
    const [i0, i1] = runOf(h, 'idle');
    expect(i1 - i0).toBeGreaterThan(BURST_TIME + 1);
    const t0 = i0 + 0.2;
    at(t0);
    expect(hz.phaseOf('flock')).toBe('idle');
    const landing = { ...HITS.flock.hop, s: 1 };
    expect(hitAt(hz, 'flock', { hop: landing, cat: { x: 15.4, y: 3.6, z: 18 } })).toBe(null); // the landing itself is safe
    at(t0 + 0.1);
    expect(hz.phaseOf('flock')).toBe('active');
    expect(calls.some((c) => c.name === 'pounceWhoosh')).toBe(true); // the wings
    const climb = { id: 'out-10-up', kind: 'climb', s: 0.4, x0: 16.75, z0: 17.3, x1: 16.75, z1: 15.4 };
    expect(hitAt(hz, 'flock', { hop: climb, cat: { x: 16.75, y: 4.4, z: 16.6 } })).toBe('flock');
    // once they have settled, the same climb is safe
    at(t0 + 0.1 + BURST_TIME + 0.1);
    expect(hz.phaseOf('flock')).toBe('idle');
    expect(hitAt(hz, 'flock', { hop: climb, cat: { x: 16.75, y: 4.4, z: 16.6 } })).toBe(null);
  });

  it('flock: landing away from them, or a hop that ends between frames away from them, makes no burst', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'flock');
    const { hz, at } = make(alone(LONG_LEAP_ROOFS, h));
    const [i0] = runOf(h, 'idle');
    at(i0 + 0.2);
    hitAt(hz, 'flock', { hop: { id: 'return-7-east', kind: 'leap', s: 0.6, x0: 3.1, z0: 18, x1: 5.4, z1: 18 }, cat: { x: 4.5, y: 4, z: 18 } });
    hitAt(hz, 'flock', { hop: null, cat: { x: 5.4, y: 3.6, z: 18 } });
    at(i0 + 0.3);
    expect(hz.phaseOf('flock')).toBe('idle');
    // a hop to beside them that ended between two frames (a long frame skipped its touchdown) still bursts them
    hitAt(hz, 'flock', { hop: { ...HITS.flock.hop, s: 0.7 } });
    hitAt(hz, 'flock', { hop: null, cat: { x: 15.4, y: 3.6, z: 18 } });
    at(i0 + 0.4);
    expect(hz.phaseOf('flock')).toBe('active');
  });

  it('wave: on the Pinnacle top or mid-leap onto it; not on the lip, not on another leap clear of it, not at the sea below', () => {
    const h = specOf(LONG_LEAP_LIGHTHOUSE, 'wave');
    const { hz, at } = make(alone(LONG_LEAP_LIGHTHOUSE, h));
    at(mid(h, 'active'));
    const out = { id: 'leap-pinnacle-out', kind: 'leap', s: 0.3, x0: -39.65, z0: -12, x1: -42.5, z1: -12 };
    expect(hitAt(hz, 'wave', { hop: out, cat: { x: -40.5, y: 6.8, z: -12 } })).toBe('wave'); // outside the radius, but on its gap
    expect(hitAt(hz, 'wave', { cat: { x: -39.65, y: PLATEAU_Y, z: -12 } })).toBe(null); // the plateau's lip
    expect(hitAt(hz, 'wave', { hop: { ...out, id: 'leap-pinnacle-back' }, cat: { x: -40.5, y: 6.8, z: -12 } })).toBe(null);
    expect(hitAt(hz, 'wave', { cat: { x: PINNACLE.x + 1, y: 0, z: PINNACLE.z } })).toBe(null); // the sea's edge, far below
  });

  it('wind: only on its own crossing, and only while she is moving (over 0.2 m/s)', () => {
    const h = specOf(LONG_LEAP_LIGHTHOUSE, 'wind');
    const { hz, at } = make(alone(LONG_LEAP_LIGHTHOUSE, h));
    at(mid(h, 'active'));
    expect(hitAt(hz, 'wind', { ctx: { speed: 0 } })).toBe(null); // waiting at a post
    expect(hitAt(hz, 'wind', { ctx: { speed: 0.2 } })).toBe(null);
    expect(hitAt(hz, 'wind', { ctx: { speed: 0.25 } })).toBe('wind');
    expect(hitAt(hz, 'wind', { ctx: undefined })).toBe(null);
    expect(hitAt(hz, 'wind', { crossing: 'stair-3' })).toBe(null);
    expect(hitAt(hz, 'wind', { crossing: null })).toBe(null);
  });

  it('gulls: a burst knocks her off a leap onto or off the Pinnacle; standing among them is safe', () => {
    const h = specOf(LONG_LEAP_LIGHTHOUSE, 'gulls');
    const { hz, at } = make(alone(LONG_LEAP_LIGHTHOUSE, h));
    at(mid(h, 'active'));
    expect(hitAt(hz, 'gulls', { hop: null, cat: { x: -42.5, y: PLATEAU_Y, z: -12 } })).toBe(null);
    expect(hitAt(hz, 'gulls', { hop: { id: 'leap-pinnacle-out', kind: 'leap', s: 0.6, x0: -39.65, z0: -12, x1: -42.5, z1: -12 }, cat: { x: -41.5, y: 6.7, z: -12 } })).toBe('gulls');
  });

  it('the whole course: the first hazard that hits, in course order; a hit outside every window is null', () => {
    const { hz, at } = make(LONG_LEAP_LIGHTHOUSE);
    const wave = specOf(LONG_LEAP_LIGHTHOUSE, 'wave');
    const gulls = specOf(LONG_LEAP_LIGHTHOUSE, 'gulls');
    let both = -1;
    for (let t = 0; t < 48 && both < 0; t += 0.01) if (hazardPhase(wave.rhythm, t) === 'active' && hazardPhase(gulls.rhythm, t) === 'active') both = t;
    expect(both).toBeGreaterThanOrEqual(0);
    at(both);
    const onto = { id: 'leap-pinnacle-out', kind: 'leap', s: 0.6, x0: -39.65, z0: -12, x1: -42.5, z1: -12 };
    expect(hz.hits({ x: -41.5, y: 6.7, z: -12 }, onto, null)).toBe('wave');
    hz.dispose();
  });

  it('"Again" after a hit cut a hop toward them short: no phantom burst at the start', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'flock');
    const { hz, at, calls } = make(alone(LONG_LEAP_ROOFS, h));
    const [i0] = runOf(h, 'idle');
    at(i0 + 0.2);
    hitAt(hz, 'flock', { hop: { ...HITS.flock.hop, s: 0.5 } }); // mid-hop toward them when the attempt failed
    at(0); // Again: she is back at the start, no hop
    const before = calls.filter((c) => c.name === 'pounceWhoosh').length;
    hz.hits({ x: 1.75, y: 3.6, z: 18 }, null, null);
    expect(calls.filter((c) => c.name === 'pounceWhoosh').length).toBe(before);
    expect(hitAt(hz, 'flock', { hop: { ...HITS.flock.hop, s: 0.5 } })).toBe(null); // and no burst to hit her
  });

  it('"Again" (the attempt clock going back) replays the same rhythm and clears a burst', () => {
    const h = specOf(LONG_LEAP_ROOFS, 'flock');
    const { hz, at } = make(alone(LONG_LEAP_ROOFS, h));
    const [i0] = runOf(h, 'idle');
    at(i0 + 0.2);
    hitAt(hz, 'flock', { hop: { ...HITS.flock.hop, s: 1 }, cat: { x: 15.4, y: 3.6, z: 18 } });
    at(i0 + 0.3);
    expect(hz.phaseOf('flock')).toBe('active');
    at(0); // Again
    expect(hz.phaseOf('flock')).toBe(hazardPhase(h.rhythm, 0));
    at(i0 + 0.3);
    expect(hz.phaseOf('flock')).toBe('idle');
  });
});

describe('tells: a visible motion and a sound', () => {
  for (const { course, h } of ALL) {
    it(`${h.id}: its prop moves in the tell and the active window, and the sound plays once per tell`, () => {
      const { hz, at, calls } = make(alone(course, h));
      const root = /** @type {THREE.Object3D} */ (hz.props.get(h.id));
      expect(root).toBeTruthy();
      at(mid(h, 'idle'));
      const idle = poseOf(root);
      at(mid(h, 'tell'));
      expect(poseDelta(idle, poseOf(root))).toBeGreaterThan(0.01);
      at(mid(h, 'active'));
      expect(poseDelta(idle, poseOf(root))).toBeGreaterThan(0.01);
      // two whole cycles at 60 frames a second: exactly one tell sound in each tell
      calls.length = 0;
      let tells = 0;
      let last = 'none';
      for (let t = 0; t < 2 * h.rhythm.period; t += 1 / 60) {
        at(t);
        const ph = hazardPhase(h.rhythm, t);
        if (ph === 'tell' && last !== 'tell') tells++;
        last = ph;
      }
      expect(tells).toBeGreaterThanOrEqual(2);
      const inTell = calls.filter((c) => hazardPhase(h.rhythm, c.t) === 'tell');
      expect(inTell.length).toBe(tells);
      hz.dispose();
    });
  }

  it('a missing audio object, or one without the sounds, never throws', () => {
    for (const course of COURSES) {
      for (const audio of [null, undefined, {}]) {
        const scene = new THREE.Scene();
        const hz = createHazards(course, { scene, audio, reducedMotion: false });
        for (let t = 0; t < 20; t += 0.1) hz.update(t);
        hz.dispose();
      }
    }
  });
});

describe('Review Focus #4: reduced motion keeps every tell and every hit, with smaller motions', () => {
  for (const { course, h } of ALL) {
    it(`${h.id}: still has its tell, still hits, and moves less`, () => {
      const full = make(alone(course, h));
      const calm = make(alone(course, h), { reducedMotion: true });
      const fullRoot = /** @type {THREE.Object3D} */ (full.hz.props.get(h.id));
      const calmRoot = /** @type {THREE.Object3D} */ (calm.hz.props.get(h.id));
      full.at(mid(h, 'idle')); calm.at(mid(h, 'idle'));
      const fullIdle = poseOf(fullRoot), calmIdle = poseOf(calmRoot);
      for (const phase of /** @type {const} */ (['tell', 'active'])) {
        const t = mid(h, phase);
        full.at(t); calm.at(t);
        expect(calm.hz.phaseOf(h.id)).toBe(phase);
        const a = poseDelta(fullIdle, poseOf(fullRoot));
        const b = poseDelta(calmIdle, poseOf(calmRoot));
        expect(b).toBeGreaterThan(0.005); // shortened, not removed
        expect(b).toBeLessThan(a);
      }
      expect(hitAt(calm.hz, h.id)).toBe(h.id);
      // and its tell sound still plays
      calm.calls.length = 0;
      const [s0, s1] = runOf(h, 'tell');
      calm.at(s0 - 0.05); calm.at((s0 + s1) / 2);
      expect(calm.calls.length).toBe(1);
      full.hz.dispose(); calm.hz.dispose();
    });
  }
});

describe('props', () => {
  it('dispose() takes every object it added out of the scene and disposes what it made', () => {
    for (const course of COURSES) {
      const scene = new THREE.Scene();
      scene.add(new THREE.Object3D()); // something of the walk's, which must stay
      const before = scene.children.length;
      let count = 0;
      scene.traverse(() => { count++; });
      const hz = createHazards(course, { scene, reducedMotion: false });
      expect(scene.children.length).toBeGreaterThan(before);
      /** @type {Set<{ dispose(): void, addEventListener: Function }>} */
      const made = new Set();
      for (const root of hz.props.values()) {
        root.traverse((o) => {
          const m = /** @type {THREE.Mesh} */ (o);
          if (m.geometry) made.add(m.geometry);
          if (m.material) for (const x of [m.material].flat()) made.add(x);
        });
      }
      expect(made.size).toBeGreaterThan(0);
      const disposed = new Set();
      for (const r of made) r.addEventListener('dispose', () => disposed.add(r));
      hz.update(3);
      hz.dispose();
      expect(scene.children.length).toBe(before);
      let after = 0;
      scene.traverse(() => { after++; });
      expect(after).toBe(count);
      expect(disposed.size).toBe(made.size);
      hz.dispose(); // twice is harmless
    }
  });

  it('the Lighthouse props use the real tower and lay their seaward way out to the west', () => {
    expect(PROPS_TOWER).toEqual({ x: TOWER.x, z: TOWER.z });
    expect(RAIL).toEqual({ r: GALLERY_RAIL.r, from: GALLERY_RAIL.from, to: GALLERY_RAIL.to, y: GALLERY_Y });
    expect(LIGHTHOUSE_SEAWARD.x).toBeLessThan(0);
  });

  it('the dozing cat sits out of her way: its sill is at least 1 m over the out-10 roof and clear of the climb', () => {
    const sill = sleeperSill(specOf(LONG_LEAP_ROOFS, 'sleeper').at);
    expect(sill.y - LEVELS.OUTRIGGER).toBeGreaterThanOrEqual(1 - 1e-9);
    expect(sill.y).toBeLessThan(LEVELS.FLAT - 0.4); // under the terrace's eave, with room for the cat
    expect(Math.abs(sill.x - 17)).toBeGreaterThan(0.9); // roofTerrace-up climbs at x 17
    expect(sill.z).toBeLessThan(12.3); // against the terrace's back wall (z 12)
  });

  it('the washing line hangs beside the side returns\' leaps, on the two extensions either side of its gap', () => {
    const ground = roofsArea().ground;
    const line = washingLine(specOf(LONG_LEAP_ROOFS, 'washing').at);
    for (const x of [line.x0, line.x1]) expect(ground.y(x, line.z)).toBeCloseTo(LEVELS.EXTENSION, 5);
    expect(ground.y((line.x0 + line.x1) / 2, line.z)).toBeLessThan(LEVELS.EXTENSION - 1); // over the gap
    expect(line.z).toBeLessThan(18 - 0.5); // off the leaps' line (z 18)
  });

  it('knock: the wind blows her outward from the tower, the wave out to sea, the others away from themselves', () => {
    const { hz } = make(LONG_LEAP_LIGHTHOUSE);
    const cat = HITS.wind.cat;
    const k = hz.knock('wind', cat);
    const ox = cat.x - TOWER.x, oz = cat.z - TOWER.z, ol = Math.hypot(ox, oz);
    expect(k.x * ox / ol + k.z * oz / ol).toBeGreaterThan(0.99);
    expect(hz.knock('wave', HITS.wave.cat).x).toBeLessThan(-0.99);
    const g = hz.knock('gulls', { x: -41, y: 6, z: -12.4 });
    expect(g.x).toBeGreaterThan(0.99);
    const r = make(LONG_LEAP_ROOFS).hz;
    const s = r.knock('sleeper', HITS.sleeper.cat);
    expect(Math.hypot(s.x, s.z)).toBeCloseTo(1, 6);
    expect(s.x).toBeLessThan(0); // she is west of it
    expect(r.knock('washing', HITS.washing.cat).z).toBeGreaterThan(0.99); // the way the washing swings
    expect(Math.hypot(r.knock('nobody', HITS.washing.cat).x, r.knock('nobody', HITS.washing.cat).z)).toBeCloseTo(1, 6);
  });
});

describe('the soft tumble', () => {
  /** @param {import('../src/types/trialhazards.js').TumbleGround} ground */
  function fall(ground, from, away, reducedMotion = false) {
    const cat = { position: new THREE.Vector3(from.x, from.y, from.z), rotation: { z: 0 } };
    const tb = createTumble(cat, ground, { reducedMotion });
    tb.start(from, away);
    expect(tb.active).toBe(true);
    let t = 0;
    let minY = Infinity;
    let midPerch = 0;
    let done = false;
    while (!done && t < 5) {
      done = tb.update(1 / 60);
      t += 1 / 60;
      minY = Math.min(minY, cat.position.y - ground.y(cat.position.x, cat.position.z));
      if (t < 0.2) midPerch = Math.max(midPerch, tb.perchY);
    }
    return { cat, tb, t, minY, midPerch };
  }

  it('ends grounded at the ground under its end point within 1.2 s (0.6 s with reduced motion)', () => {
    expect(TUMBLE_TIME).toBeLessThanOrEqual(1.2);
    expect(TUMBLE_TIME_REDUCED).toBeLessThanOrEqual(0.6);
    for (const reduced of [false, true]) {
      const { cat, tb, t, minY, midPerch } = fall(FLAT_GROUND, { x: 2, y: 5, z: -1 }, null, reduced);
      expect(t).toBeLessThanOrEqual((reduced ? 0.6 : 1.2) + 1e-9);
      expect(cat.position.y).toBe(0);
      expect(tb.active).toBe(false);
      expect(tb.perchY).toBe(0);
      expect(midPerch).toBeGreaterThan(0);
      expect(minY).toBeGreaterThanOrEqual(-1e-9); // never under the ground on the way
      expect(cat.rotation.z).toBe(0); // upright again
      expect(tb.update(1 / 60)).toBe(true); // done stays done
    }
  });

  it('drifts along `away`', () => {
    const { cat } = fall(FLAT_GROUND, { x: 2, y: 5, z: -1 }, { x: 0, z: 2 });
    expect(cat.position.z).toBeGreaterThan(-1 + 0.3);
    expect(cat.position.x).toBeCloseTo(2, 9);
  });

  it('a fall off the railing walk, blown outward, lands on the plateau, not the gallery', () => {
    const ground = lighthouseArea().ground;
    const from = HITS.wind.cat;
    expect(ground.y(from.x, from.z)).toBe(GALLERY_Y);
    const { hz } = make(LONG_LEAP_LIGHTHOUSE);
    for (const away of [hz.knock('wind', from), null]) {
      const { cat, minY } = fall(ground, from, away);
      expect(cat.position.y).toBe(PLATEAU_Y);
      expect(cat.position.y).toBe(ground.y(cat.position.x, cat.position.z));
      expect(Math.hypot(cat.position.x - TOWER.x, cat.position.z - TOWER.z)).toBeGreaterThanOrEqual(4.7);
      expect(minY).toBeGreaterThanOrEqual(-1e-9);
    }
  });

  it('a wave washes her off the Pinnacle into the sea\'s edge', () => {
    const ground = lighthouseArea().ground;
    const { hz } = make(LONG_LEAP_LIGHTHOUSE);
    const { cat } = fall(ground, HITS.wave.cat, hz.knock('wave', HITS.wave.cat));
    expect(cat.position.y).toBe(0);
    expect(cat.position.x).toBeLessThan(HITS.wave.cat.x);
  });

  it('the dozing cat swats her off the outrigger down below the roofs she walks', () => {
    const ground = roofsArea().ground;
    const from = HITS.sleeper.cat;
    expect(ground.y(from.x, from.z)).toBeCloseTo(LEVELS.OUTRIGGER, 5);
    const { hz } = make(LONG_LEAP_ROOFS);
    const { cat } = fall(ground, from, hz.knock('sleeper', from));
    expect(cat.position.y).toBeLessThan(LEVELS.EXTENSION);
    expect(cat.position.y).toBe(ground.y(cat.position.x, cat.position.z));
  });

  it('the dozing cat swats her off the terrace down to the side return, never onto the walled-in slates (VOID)', () => {
    const ground = roofsArea().ground;
    const { hz } = make(LONG_LEAP_ROOFS);
    // on the terrace by hoop 3, near its east end, and half way up the climb: all within the sleeper's reach
    for (const from of [{ x: 17, y: 6.6, z: 11.2 }, { x: 18, y: 6.6, z: 10.5 }, { x: 17, y: 5.8, z: 12 }]) {
      const { cat } = fall(ground, from, hz.knock('sleeper', from));
      const y = cat.position.y;
      expect([from, y <= LEVELS.EXTENSION, Math.abs(y - LEVELS.VOID) > 1e-6]).toEqual([from, true, true]);
    }
  });

  it('before start, and after it, update() reports done; a bad dt never moves her backwards', () => {
    const cat = { position: new THREE.Vector3(0, 3, 0) };
    const tb = createTumble(cat, FLAT_GROUND, { reducedMotion: false });
    expect(tb.update(0.1)).toBe(true);
    expect(cat.position.y).toBe(3);
    tb.start({ x: 0, y: 3, z: 0 });
    expect(tb.update(NaN)).toBe(false);
    expect(tb.update(-1)).toBe(false);
    expect(tb.duration).toBe(TUMBLE_TIME);
  });
});
