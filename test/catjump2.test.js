import { describe, it, expect, beforeAll, afterAll } from 'vitest';
import * as THREE from 'three';
import { buildCat } from '../src/cat/model.js';
import { animateCat, setJumpPose } from '../src/cat/animator.js';
import { poseJump, AIR, LAND, HIGH, LONG, DROP, EDGE, lookOverEdge, at, jumpKind, JUMP_KIND, PARTNER_JUMP } from '../src/cat/jumppose.js';
import { jumpProgress, partnerJump, loadJumpPoses } from '../src/game/jumpclock.js';
import { BASE_POUNCE_ARC, POUNCE_HOP_TIME, BASE_POUNCE_HOP } from '../src/player.js';
import { climbArc } from '../src/climbarc.js';
import { HOP, GAP_MIN } from '../src/traversal.js';
import { LEAP_PITCH } from '../src/traversallive.js';
import { PRESETS, DRESSED, triangles, fingerprintCat } from './helpers/catfingerprint.js';

// Cat jump round 2 (docs/superpowers/specs/2026-12-07-cat-jump-design.md): a jump up, across and down each
// posed its own way (cat/jumppose.js HIGH, LONG, DROP), picked by the jump's own rise and reach
// (jumpKind, kept by game/jumpclock.js); the same clock and poses for partner cats (partnerJump); and the
// reduced-motion pounce, which does not leave the ground, holding the reach.

beforeAll(async () => { await loadJumpPoses(); setJumpPose(poseJump); });
afterAll(() => setJumpPose(null));

const KINDS = { high: HIGH, long: LONG, drop: DROP };
const lowest = (obj) => { obj.updateMatrixWorld(true); return new THREE.Box3().setFromObject(obj).min.y; };
// One cat, posed as a jump of `kind` at `u` (what game/jumpclock.js leaves on the cat).
const posed = (breed, state, u, kind, acc, rm = false) => {
  const cat = buildCat(breed, acc);
  cat.userData.jumpClock = { pose: state, len: 1, el: 0, kind, drawn: state, lift: 0 };
  animateCat(cat, state, 1.3, 0, rm, 1, u);
  return cat;
};
const bodyOf = (cat) => cat.userData.parts.body;

describe('the three kinds of jump: curves', () => {
  it('ease through every key and never leave the span between two keys', () => {
    for (const K of [HIGH.air, HIGH.land, LONG.air, LONG.land, DROP.air, DROP.land]) {
      for (const [name, keys] of Object.entries(K)) {
        if (!Array.isArray(keys)) continue;
        for (const [x, y] of keys) expect(at(keys, x), name).toBeCloseTo(y, 12);
        for (let i = 0; i + 1 < keys.length; i++) {
          const lo = Math.min(keys[i][1], keys[i + 1][1]), hi = Math.max(keys[i][1], keys[i + 1][1]);
          for (let s = 0; s <= 1; s += 0.1) {
            const v = at(keys, keys[i][0] + s * (keys[i + 1][0] - keys[i][0]));
            expect(v, name).toBeGreaterThanOrEqual(lo - 1e-12);
            expect(v, name).toBeLessThanOrEqual(hi + 1e-12);
          }
        }
      }
    }
  });
  it('never shorten a leg in the air', () => {
    for (const K of Object.values(KINDS)) for (let u = 0; u <= 1; u += 0.01) expect(at(K.air.hindLen, u)).toBeGreaterThanOrEqual(1);
  });
  it('carry every channel of the plain jump, and keep its resting points', () => {
    for (const K of Object.values(KINDS)) {
      expect(Object.keys(K.air).sort()).toEqual(Object.keys(AIR).sort());
      expect(Object.keys(K.land).sort()).toEqual(Object.keys(LAND).sort());
      expect(K.air.rest).toBe(AIR.rest);
      expect(K.land.rest).toBe(LAND.rest);
    }
  });
});

describe('the three kinds of jump: poses', () => {
  it('up: steep off the hind legs, the forelegs reaching up past level, then hooked over the edge; the hind legs tucked after', () => {
    const off = posed('tabby', 'pounce', 0.1, 'high'), top = posed('tabby', 'pounce', 0.45, 'high'), edge = posed('tabby', 'pounce', 0.85, 'high');
    expect(bodyOf(off).rotation.x).toBeGreaterThan(0.5);
    expect(bodyOf(posed('tabby', 'pounce', 0.25, 'high')).rotation.x).toBeGreaterThan(bodyOf(posed('tabby', 'pounce', 0.25, '')).rotation.x + 0.3);
    expect(top.userData.parts.legs[0].rotation.x).toBeGreaterThan(Math.PI / 2); // forelegs above level
    expect(edge.userData.parts.legs[0].userData.stride.w).toBeGreaterThan(0.3); // hooked
    expect(edge.userData.parts.legs[2].userData.stride.w).toBeGreaterThan(0.8); // tucked
  });
  it('across: flatter and longer than the plain pounce, the hind legs straight back until late', () => {
    const most = (kind) => Math.max(...[0, 0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9, 1].map((u) => Math.abs(bodyOf(posed('tabby', 'pounce', u, kind)).rotation.x)));
    expect(most('long')).toBeLessThan(0.15);
    expect(most('long')).toBeLessThan(most('') / 2);
    const mid = posed('tabby', 'pounce', 0.5, 'long'), plain = posed('tabby', 'pounce', 0.5, '');
    expect(bodyOf(mid).scale.z).toBeGreaterThan(bodyOf(plain).scale.z + 0.05);
    expect(mid.userData.parts.legs[2].rotation.x).toBeLessThan(-1);
    expect(mid.userData.parts.legs[2].userData.stride.w).toBeLessThan(0.1);
  });
  it('down: nose-down from early on, the forelegs straight and reaching down, the hind legs kept back, the tail up', () => {
    for (let u = 0.2; u <= 1; u += 0.1) {
      const c = posed('tabby', 'pounce', u, 'drop').userData.parts;
      expect(c.body.rotation.x).toBeLessThan(-0.25);
      expect(c.legs[0].userData.stride.w).toBe(0);
      expect(c.legs[2].rotation.x).toBeLessThan(0);
      expect(c.tail.rotation.x).toBeLessThan(posed('tabby', 'pounce', u, '').userData.parts.tail.rotation.x + 0.05);
    }
  });
  it('down lands deeper than the plain landing; up lands with the rump low and no deep give', () => {
    const minY = (kind) => Math.min(...[0, 0.1, 0.2, 0.3, 0.4, 0.5].map((v) => bodyOf(posed('tabby', 'land', v, kind)).position.y));
    expect(minY('drop')).toBeLessThan(minY('') - 0.02);
    expect(minY('high')).toBeGreaterThan(minY('') + 0.02);
    expect(bodyOf(posed('tabby', 'land', 0.1, 'high')).rotation.x).toBeGreaterThan(0);
  });
});

// The arc each kind flies (the game's own numbers): metres above where it took off, and the floor under the paws.
const climb = climbArc({ x: 0, y: 0, z: 0 }, { x: 0, y: 1.0, z: -0.8 }, BASE_POUNCE_ARC);
const fall = climbArc({ x: 0, y: 1.2, z: 0 }, { x: 0, y: 0, z: -0.6 }, BASE_POUNCE_ARC);
const leapApex = HOP.leap.apex + HOP.leap.apexPerM * 2;
const ARCS = {
  // up onto a 1 m ledge: off the ground, and over the ledge's top for the last stretch
  high: { lift: (s) => -climb.dy * s + climb.apex * 4 * s * (1 - s), floor: (s) => (s >= 0.9 ? -climb.dy : 0) },
  // across a 2 m gap, level, the whole cat pitched as traversallive.js pitches it: the floor at either rim
  long: { lift: (s) => leapApex * 4 * s * (1 - s), floor: (s) => (s <= 0.15 || s >= 0.85 ? 0 : -Infinity), pitch: (s) => LEAP_PITCH * (1 - 2 * s) },
  // down 1.2 m: never into the ground it lands on
  drop: { lift: (s) => fall.dy * (1 - s) + fall.apex * 4 * s * (1 - s) - fall.dy, floor: () => -fall.dy },
};

describe('the three kinds of jump: on their own arcs', () => {
  // One cat per breed and dress, built once and re-posed for every sample (building ~150 cats per kind was most of the time);
  // each sample sets the clock and the pose afresh, and the 'leave nothing behind' test below pins that no pose state lingers.
  const cats = new Map();
  const catFor = (breed, acc) => { const k = breed + (acc ? '+' : ''); if (!cats.has(k)) cats.set(k, buildCat(breed, acc)); return cats.get(k); };
  // Split by kind so each test fits the 30 s limit with room to spare on a loaded machine (the three together were 11 s alone).
  for (const [kind, arc] of Object.entries(ARCS)) it(`keep every paw out of the ground, dressed and bare, every preset: ${kind}`, () => {
    for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) {
      const cat = catFor(breed, acc);
      for (let u = 0.03; u < 0.995; u += 0.04) {
        cat.rotation.set(0, 0, 0); cat.rotation.order = 'XYZ';
        cat.userData.jumpClock = { pose: 'pounce', len: 1, el: 0, kind, drawn: 'pounce', lift: 0 };
        animateCat(cat, 'pounce', 1.3, 0, false, 1, u);
        if (arc.pitch) { cat.rotation.order = 'YXZ'; cat.rotation.x = arc.pitch(u); }
        expect(lowest(cat) + arc.lift(u), `${kind} ${breed} u ${u.toFixed(2)}`).toBeGreaterThanOrEqual(arc.floor(u) - 0.01);
      }
    }
  });
  it('land on the ground, never in it, all the way through', () => {
    for (const kind of Object.keys(KINDS)) for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) {
      const cat = catFor(breed, acc);
      for (let v = 0; v <= 1; v += 0.1) {
        cat.rotation.set(0, 0, 0); cat.rotation.order = 'XYZ';
        cat.userData.jumpClock = { pose: 'land', len: 1, el: 0, kind, drawn: 'land', lift: 0 };
        animateCat(cat, 'land', 1.3, 0, false, 1, v);
        expect(lowest(cat), `${kind} ${breed} v ${v.toFixed(1)}`).toBeGreaterThanOrEqual(-0.01);
      }
    }
  });
  it('leave nothing behind, and add no triangles', () => {
    for (const kind of Object.keys(KINDS)) for (const breed of ['tabby', 'digit']) {
      const fresh = buildCat(breed, DRESSED);
      animateCat(fresh, 'follow', 2, 0, false);
      const cat = buildCat(breed, DRESSED), n = triangles(cat);
      cat.userData.jumpClock = { pose: 'pounce', len: 1, el: 0, kind, drawn: 'pounce', lift: 0 };
      for (let u = 0; u <= 1; u += 0.1) animateCat(cat, 'pounce', 1.3 + u, 0, false, 1, u);
      for (let v = 0; v <= 1; v += 0.25) animateCat(cat, 'land', 1.7 + v, 0, false, 1, v);
      expect(triangles(cat)).toBe(n);
      cat.userData.jumpClock = undefined;
      animateCat(cat, 'follow', 2, 0, false);
      expect(fingerprintCat(cat)).toEqual(fingerprintCat(fresh));
    }
  });
});

describe('the kind of a jump (game/jumpclock.js)', () => {
  it('is up or down for a steep or short rise or fall, across for a long level reach, else the plain pounce', () => {
    expect(jumpKind(0, 0)).toBe('');
    expect(jumpKind(0.2, 0.8)).toBe('');
    expect(jumpKind(1.0, 0.8)).toBe('high');
    expect(jumpKind(0.35, 1)).toBe('high');
    expect(jumpKind(-1.2, 0.6)).toBe('drop');
    expect(jumpKind(0, 2)).toBe('long');
    expect(jumpKind(0.5, 3)).toBe('long');
    expect(jumpKind(-0.6, 3)).toBe('long');
    expect(jumpKind(JUMP_KIND.rise, 0)).toBe('high');
  });
  it("takes a traversal hop's own kind, and a perch climb's rise and reach", () => {
    const dt = 1 / 60, kindAfter = (s, player) => { const cat = new THREE.Group(); jumpProgress(cat, s, 'pounce', dt, player); return cat.userData.jumpClock.kind; };
    const hop = (kind, dy, dist) => ({ traversal: { pose: 'pounce', progress: 0.2, hop: { kind, dy, dist } } });
    expect(kindAfter(hop('climb', 0.8, 1))).toBe('high');
    expect(kindAfter(hop('drop', -1, 1))).toBe('drop');
    expect(kindAfter(hop('leap', 0, GAP_MIN))).toBe('long');
    expect(kindAfter(hop('leap', 1.5, 1.2))).toBe('high');
    expect(kindAfter({ climbT: 0.4 }, { climbArc: climb })).toBe('high');
    expect(kindAfter({ climbT: 0.4 }, { climbArc: fall })).toBe('drop');
    expect(kindAfter({ climbT: 0.3 }, { climbArc: climbArc({ x: 0, y: 0, z: 0 }, { x: 0.5, y: 0.1, z: 0 }) })).toBe('');
    expect(kindAfter({ pounceTime: 0.3 })).toBe('');
  });
  it('carries the kind through the landing, and forgets it after', () => {
    const cat = new THREE.Group(), dt = 1 / 60, player = { climbArc: fall };
    jumpProgress(cat, { climbT: 0.4 }, 'pounce', dt, player);
    jumpProgress(cat, { landTime: 0.1 }, 'land', dt, player);
    expect(cat.userData.jumpClock.kind).toBe('drop');
    jumpProgress(cat, {}, 'follow', dt, player);
    expect(cat.userData.jumpClock.kind).toBe('');
  });
});

describe('the reduced-motion pounce (it does not leave the ground)', () => {
  it('holds the reach in the air: no clock', () => {
    const cat = new THREE.Group(), dt = 1 / 60;
    expect(jumpProgress(cat, { pounceTime: 0.3, reducedMotion: true }, 'pounce', dt)).toBeUndefined();
    expect(jumpProgress(cat, { pounceTime: 0.28, reducedMotion: true }, 'pounce', dt)).toBeUndefined();
    expect(jumpProgress(cat, { landTime: 0.12, reducedMotion: true }, 'land', dt)).toBe(0); // the landing still plays
    expect(jumpProgress(new THREE.Group(), { pounceTime: 0.3 }, 'pounce', dt)).toBe(0);
  });
  it('so no paw goes into the ground on any frame, dressed and bare, every preset', () => {
    for (const breed of PRESETS) for (const acc of [undefined, DRESSED]) {
      const cat = buildCat(breed, acc), s = { pounceTime: POUNCE_HOP_TIME, landTime: 0, reducedMotion: true }, dt = 1 / 60;
      for (let i = 0; i < 30; i++) {
        const pose = s.pounceTime > 0 ? 'pounce' : s.landTime > 0 ? 'land' : 'follow';
        animateCat(cat, pose, 1 + i * dt, 0, true, 1, jumpProgress(cat, s, pose, dt));
        expect(lowest(cat), `${breed} frame ${i}`).toBeGreaterThanOrEqual(-0.01);
        if (s.pounceTime > 0) { s.pounceTime -= dt; if (!(s.pounceTime > 0)) s.landTime = 0.12; } else if (s.landTime > 0) s.landTime -= dt;
      }
    }
  });
});

describe("a partner's jump (co-walk, remote and couch cats: game/jumpclock.js partnerJump)", () => {
  const dt = 1 / 60;
  it('runs its own clock through the pounce, lands when the wire goes straight back to standing, then lets go', () => {
    const cat = new THREE.Group(), us = [];
    for (let i = 0; i < 18; i++) us.push(partnerJump(cat, 'pounce', dt, 0, true, false));
    expect(us[0]).toBe(0);
    for (let i = 1; i < us.length; i++) expect(us[i]).toBeGreaterThan(us[i - 1]);
    expect(us[17]).toBeCloseTo((17 * dt) / PARTNER_JUMP.air, 9);
    expect(partnerJump(cat, 'follow', dt, 0, true, false)).toBe(0);
    expect(cat.userData.jumpClock.drawn).toBe('land');
    let frames = 1;
    while (cat.userData.jumpClock.drawn === 'land') { partnerJump(cat, 'follow', dt, 0, true, false); frames++; }
    expect(frames - 1).toBe(Math.ceil(PARTNER_JUMP.land / dt)); // the landing's frames, then standing
    expect(cat.userData.jumpClock.drawn).toBe('follow');
    expect(partnerJump(cat, 'follow', dt, 0, true, false)).toBeUndefined();
  });
  it("follows the wire's own landing, and never lands into a pose that is not standing", () => {
    const a = new THREE.Group();
    partnerJump(a, 'pounce', dt, 0, true, false);
    expect(partnerJump(a, 'land', dt, 0, true, false)).toBe(0);
    expect(a.userData.jumpClock.drawn).toBe('land');
    const b = new THREE.Group();
    partnerJump(b, 'pounce', dt, 0, true, false);
    expect(partnerJump(b, 'scared', dt, 0, true, false)).toBeUndefined();
    expect(b.userData.jumpClock.drawn).toBe('scared');
  });
  it('hops a remote cat (whose height on the wire leaves the hop out), never the couch cat (whose does not)', () => {
    const remote = new THREE.Group(), couch = new THREE.Group();
    let top = 0;
    for (let i = 0; i < 18; i++) {
      partnerJump(remote, 'pounce', dt, 0, true, false);
      partnerJump(couch, 'pounce', dt, 0, false, false);
      top = Math.max(top, remote.userData.jumpClock.lift);
      expect(couch.userData.jumpClock.lift).toBe(0);
    }
    expect(top).toBeGreaterThan(0.95 * BASE_POUNCE_HOP);
    expect(top).toBeLessThanOrEqual(PARTNER_JUMP.hop);
    partnerJump(remote, 'follow', dt, 0, true, false);
    expect(remote.userData.jumpClock.lift).toBe(0);
  });
  it('under reduced motion a remote stays down and holds the reach', () => {
    const cat = new THREE.Group();
    expect(partnerJump(cat, 'pounce', dt, 0, true, true)).toBeUndefined();
    expect(cat.userData.jumpClock.lift).toBe(0);
  });
  it('is a jump up or down when her sent height rose or fell as it began', () => {
    const up = new THREE.Group(), down = new THREE.Group(), flat = new THREE.Group();
    partnerJump(up, 'pounce', dt, 1.1, true, false);
    partnerJump(down, 'pounce', dt, -0.9, true, false);
    partnerJump(flat, 'pounce', dt, 0.05, false, false);
    expect([up, down, flat].map((c) => c.userData.jumpClock.kind)).toEqual(['high', 'drop', '']);
  });
  it('poses the partner with the same poses as her own cat (no fallback to the held reach)', () => {
    const cat = buildCat('calico'), ref = buildCat('calico');
    for (let i = 0; i < 6; i++) partnerJump(cat, 'pounce', dt, 0, true, false);
    const u = partnerJump(cat, 'pounce', dt, 0, true, false);
    animateCat(cat, 'pounce', 1.3, 0, false, 1, u);
    animateCat(ref, 'pounce', 1.3, 0, false, 1, u);
    expect(fingerprintCat(cat)).toEqual(fingerprintCat(ref));
    const held = buildCat('calico');
    animateCat(held, 'pounce', 1.3, 0, false);
    expect(fingerprintCat(cat)).not.toEqual(fingerprintCat(held));
  });
});

describe('the look over the edge (cat motion round 3, look only)', () => {
  it('has valid curves for head, paw and tail changes', () => {
    for (const [name, keys] of Object.entries(EDGE)) {
      if (!Array.isArray(keys)) continue;
      for (const [x, y] of keys) expect(at(keys, x), `EDGE.${name}`).toBeCloseTo(y, 12);
      for (let i = 0; i + 1 < keys.length; i++) {
        const lo = Math.min(keys[i][1], keys[i + 1][1]), hi = Math.max(keys[i][1], keys[i + 1][1]);
        for (let s = 0; s <= 1; s += 0.1) {
          const v = at(keys, keys[i][0] + s * (keys[i + 1][0] - keys[i][0]));
          expect(v, `EDGE.${name}`).toBeGreaterThanOrEqual(lo - 1e-12);
          expect(v, `EDGE.${name}`).toBeLessThanOrEqual(hi + 1e-12);
        }
      }
    }
  });
  it('envelopes to zero at the start and end of the crouch', () => {
    const cat = buildCat('tabby');
    cat.userData.lookOverEdgeShow = true;
    cat.userData.parts.head.updateMatrixWorld(true);
    const headStart = new THREE.Vector3().copy(cat.userData.parts.head.position);
    lookOverEdge(cat, 0, false);
    expect(cat.userData.parts.head.position).toEqual(headStart);
    cat.userData.parts.head.updateMatrixWorld(true);
    const headEnd = new THREE.Vector3().copy(cat.userData.parts.head.position);
    lookOverEdge(cat, 1, false);
    expect(cat.userData.parts.head.position.x).toBeCloseTo(headEnd.x, 5);
    expect(cat.userData.parts.head.position.y).toBeCloseTo(headEnd.y, 5);
  });
  it('does nothing without the look flag or when reduced motion', () => {
    const cat = buildCat('tabby');
    cat.userData.lookOverEdgeShow = false;
    cat.userData.parts.head.updateMatrixWorld(true);
    const headBefore = new THREE.Vector3().copy(cat.userData.parts.head.position);
    lookOverEdge(cat, 0.5, false);
    expect(cat.userData.parts.head.position).toEqual(headBefore);
    cat.userData.lookOverEdgeShow = true;
    lookOverEdge(cat, 0.5, true);
    expect(cat.userData.parts.head.position).toEqual(headBefore);
  });
});
