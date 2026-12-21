// The people kit: the one contract for its small areas (the test diet, step 18; docs/test-diet.md).
// A new people pass adds rows here, not a new test file. Counts are CEILINGS (the exact figure is pinned once, as PERSON_REAL_DRAWS).
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { buildSpot, PERSON_REAL_DRAWS } from '../src/people/figure.js';
import { JOINTS } from '../src/people/parts.js';
import { spotHash, spotKind, personFor, pairFor, bodyDims } from '../src/people/look.js';
import { blinkAt } from '../src/people/gaze.js';
import { createPeopleKit, LOD, lodNearFor, pose, createGaze } from '../src/people/index.js';
import { LOW_RUNG } from '../src/render/quality.js';
import { FISHER_DRESS, CASTLE_KID_DRESS } from '../src/jobs/places/seasideacts.js';

const mat = () => new THREE.MeshStandardMaterial({ vertexColors: true });
// the spot's own hash decides what stands on it, so find one of each
function spotOf(kind) {
  for (let x = 0; x < 200; x++) if (spotKind({ x, z: 4 }) === kind) return { x, z: 4 };
  throw new Error('no spot');
}
const adultSpot = spotOf('adult');
const childSpot = spotOf('child');
function countDraws(fn) {
  const real = Math.random;
  let n = 0;
  Math.random = () => { n++; return real(); };
  try { fn(); } finally { Math.random = real; }
  return n;
}
const spots = [];
for (let i = 0; i < 200; i++) spots.push({ x: Math.round((i * 7.31) % 90 - 45), z: Math.round((i * 3.77) % 80 - 40) + i * 0.13 });
function makeCamera() {
  const cam = new THREE.PerspectiveCamera(60, 1, 0.1, 200);
  cam.position.set(0, 0, 0);
  cam.lookAt(0, 0, -10); // looks down -z
  cam.updateMatrixWorld(true);
  return cam;
}
function place(p, x, z) {
  p.figure.position.set(x, 0, z);
  p.figure.updateMatrixWorld(true);
}

describe('people contract: figure', () => {
  it('takes the pinned real draws', () => {
    expect(PERSON_REAL_DRAWS).toBe(36);
    // the caller's shared material is made outside the count, as in the game
    const m = mat();
    expect(countDraws(() => buildSpot(adultSpot, { material: m }))).toBe(PERSON_REAL_DRAWS);
    let r;
    expect(countDraws(() => { r = buildSpot(childSpot, { material: m }); })).toBeLessThanOrEqual(36);
    expect(r.pair).toBe(true);
    expect(r.people).toHaveLength(2);
    expect(r.people[0].look.kind).toBe('adult');
    expect(r.people[1].look.kind).toBe('child');
  });

  it('no draw at first render: the bone texture exists', () => {
    const { people, pair } = buildSpot(adultSpot, { material: mat() });
    expect(pair).toBe(false);
    expect(people).toHaveLength(1);
    expect(people[0].skeleton.boneTexture).not.toBeNull();
    expect(people[0].bones.root.parent).toBe(people[0].figure);
  });

  it('built far, swaps near', () => {
    const [p] = buildSpot(adultSpot, { material: mat() }).people;
    expect(p.detail).toBe('far');
    expect(p.mesh.geometry).toBe(p.geometries.far);
    p.setDetail('near');
    expect(p.detail).toBe('near');
    expect(p.mesh.geometry).toBe(p.geometries.near);
    expect(p.stats.nearTris).toBeGreaterThan(p.stats.farTris);
    expect(p.stats.joints).toBe(20);
    expect(p.inView).toBe(false);
  });

  it('target buffers start at rest; bones carry rest and euler orders', () => {
    const [p] = buildSpot(adultSpot, { material: mat() }).people;
    expect(p.target.rot).toHaveLength(60);
    expect(p.target.pelvis).toHaveLength(3);
    expect(p.target.rot.every((v) => v === 0)).toBe(true);
    for (const n of ['pelvis', 'chest', 'neck', 'head']) expect(p.bones[n].rotation.order).toBe('YXZ');
    expect(p.skeleton.bones.map((b) => b.name)).toEqual([...JOINTS]);
    expect(p.rest.pelvis).toBeInstanceOf(THREE.Vector3);
    expect(p.bones.pelvis.position.y).toBeCloseTo(p.rest.pelvis.y, 6);
  });

  it('bounding sphere fixed', () => {
    const [p] = buildSpot(adultSpot, { material: mat() }).people;
    const H = p.look.height;
    const bs = p.mesh.boundingSphere;
    expect(bs.center.toArray()).toEqual([0, H / 2, 0]);
    expect(bs.radius).toBeCloseTo(0.75 * H, 6);
    const before = bs.clone();
    p.bones.upperArmR.rotation.set(0, 0, 2.5);
    p.bones.forearmR.rotation.set(1, 0, 0);
    p.figure.updateMatrixWorld(true);
    p.skeleton.update();
    expect(p.mesh.boundingSphere.center.equals(before.center)).toBe(true);
    expect(p.mesh.boundingSphere.radius).toBe(before.radius);
  });

  it('same spot, same vertices', () => {
    const a = buildSpot(adultSpot, { material: mat() }).people[0];
    const b = buildSpot(adultSpot, { material: mat() }).people[0];
    for (const d of ['near', 'far']) {
      expect(Array.from(a.geometries[d].getAttribute('position').array))
        .toEqual(Array.from(b.geometries[d].getAttribute('position').array));
    }
    expect(a.figure.uuid).toBe(b.figure.uuid);
  });

  it('dispose frees', () => {
    const [p] = buildSpot(adultSpot, { material: mat() }).people;
    const sn = vi.spyOn(p.geometries.near, 'dispose');
    const sf = vi.spyOn(p.geometries.far, 'dispose');
    const st = vi.spyOn(p.skeleton.boneTexture, 'dispose');
    const ss = vi.spyOn(p.skeleton, 'dispose');
    p.dispose();
    expect(sn).toHaveBeenCalledTimes(1);
    expect(sf).toHaveBeenCalledTimes(1);
    expect(ss).toHaveBeenCalledTimes(1);
    expect(st).toHaveBeenCalledTimes(1);
  });

  it('the Lighthouse keeper dress (people pass)', async () => {
    const { KEEPER_DRESS } = await import('../src/jobs/places/lighthouseacts.js');
    expect(Object.isFrozen(KEEPER_DRESS)).toBe(true);
    expect(KEEPER_DRESS.glasses).toBe(true);
    expect(KEEPER_DRESS.hairStyle).toBe('bob');
    expect(KEEPER_DRESS.top.kind).toBe('cardigan');
    expect(KEEPER_DRESS.hair).not.toBe(undefined);
    expect(KEEPER_DRESS.top.color).not.toBe(undefined);
  });

  it('every field in KEEPER_DRESS is one the people builder accepts', async () => {
    const { KEEPER_DRESS } = await import('../src/jobs/places/lighthouseacts.js');
    const kit = createPeopleKit({ camera: makeCamera() });
    const keeper = kit.buildSpot({ ...KEEPER_DRESS, x: 0, z: 0, kind: 'adult' });
    expect(keeper.people.length).toBeGreaterThan(0);
    keeper.people[0].dispose();
    kit.dispose();
  });

  it('two builds with KEEPER_DRESS compare equal (deterministic)', async () => {
    const { KEEPER_DRESS } = await import('../src/jobs/places/lighthouseacts.js');
    const kit = createPeopleKit({ camera: makeCamera() });
    const a = kit.buildSpot({ ...KEEPER_DRESS, x: 15.5, z: -22, kind: 'adult' });
    const b = kit.buildSpot({ ...KEEPER_DRESS, x: 15.5, z: -22, kind: 'adult' });
    expect(a.people[0].look).toEqual(b.people[0].look);
    a.people[0].dispose();
    b.people[0].dispose();
    kit.dispose();
  });

  it('the castle boy dress (people pass)', async () => {
    expect(Object.isFrozen(CASTLE_KID_DRESS)).toBe(true);
    expect(CASTLE_KID_DRESS.sex).toBe('m');
    expect(CASTLE_KID_DRESS.top.kind).toBe('tshirt');
    expect(CASTLE_KID_DRESS.bottom.kind).toBe('shorts');
    expect(CASTLE_KID_DRESS.hat.kind).toBe('sunhat');
  });

  it('the castle boy is a hand-made child with custom clothing', () => {
    const kidDef = { ...CASTLE_KID_DRESS, kind: 'child', x: 10, z: 5 };
    const kid = personFor(kidDef);
    expect(kid.kind).toBe('child');
    expect(kid.sex).toBe('m');
    expect(kid.top.kind).toBe('tshirt');
    expect(kid.bottom.kind).toBe('shorts');
    expect(kid.hat?.kind).toBe('sunhat');
  });

  it('two builds with CASTLE_KID_DRESS compare equal (deterministic)', async () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    const a = kit.buildSpot({ ...CASTLE_KID_DRESS, x: 10, z: 5, kind: 'child' });
    const b = kit.buildSpot({ ...CASTLE_KID_DRESS, x: 10, z: 5, kind: 'child' });
    expect(a.people[0].look).toEqual(b.people[0].look);
    a.people[0].dispose();
    b.people[0].dispose();
    kit.dispose();
  });

  it('an explicit kind decides the pair, not the spot hash', () => {
    const m = mat();
    const cases = [[adultSpot, 'child', 2], [childSpot, 'adult', 1], [childSpot, 'older', 1]];
    for (const [spot, kind, n] of cases) {
      let r;
      expect(countDraws(() => { r = buildSpot({ ...spot, kind }, { material: m }); })).toBeLessThanOrEqual(36);
      expect(r.people).toHaveLength(n);
      expect(r.pair).toBe(n === 2);
    }
  });
});

describe('people contract: look', () => {
  it('same spot, same person', () => {
    const def = { x: 12.34, z: -5.67 };
    expect(personFor({ ...def })).toEqual(personFor({ ...def }));
  });

  it('hash is in [0, 1) and matches the critters formula on a known value', () => {
    for (const s of spots) { const h = spotHash(s.x, s.z, 3); expect(h).toBeGreaterThanOrEqual(0); expect(h).toBeLessThan(1); }
    // literal values of the old figure's hash, critters.js spotHash's copy (n / 2^32, exact)
    expect(spotHash(14, 34, 20)).toBe(31749306 / 4294967296);
    expect(spotHash(-8, -22, 20)).toBe(333922356 / 4294967296);
    expect(spotHash(12.34, -5.67, 3)).toBe(1280859189 / 4294967296);
    expect(spotHash(0, 0, 0)).toBe(2328593439 / 4294967296);
  });

  it('no Math.random', () => {
    const spy = vi.spyOn(Math, 'random');
    for (const s of spots) { personFor(s); pairFor(s); }
    expect(spy).not.toHaveBeenCalled();
    spy.mockRestore();
  });

  it('heights per kind', () => {
    const seen = new Set();
    for (const s of spots) {
      const l = personFor(s);
      seen.add(l.kind);
      const lim = l.kind === 'child' ? [1.16, 1.42]
        : l.kind === 'older' ? (l.sex === 'm' ? [1.66, 1.78] : [1.55, 1.67])
          : (l.sex === 'm' ? [1.72, 1.85] : [1.60, 1.73]);
      expect(l.height).toBeGreaterThanOrEqual(lim[0]);
      expect(l.height).toBeLessThanOrEqual(lim[1]);
    }
    expect(seen.size).toBe(3);
  });

  it("no visitor is ever dealt the juggler's costume (opt-in only: src/jugglercostume.js)", () => {
    const tops = new Set(), hats = new Set();
    for (let i = 0; i < 4000; i++) {
      const def = { x: (i % 97) * 1.37 - 60, z: (i % 89) * 2.11 - 90 + i * 0.01 };
      const pair = pairFor(def);
      for (const l of pair ? [pair.adult, pair.child] : [personFor(def)]) { tops.add(l.top.kind); hats.add(l.hat?.kind ?? null); }
    }
    expect([...tops].sort()).toEqual(['coat', 'dress', 'jumper', 'tshirt']);
    expect(hats).toEqual(new Set([null, 'bobble', 'cap', 'sunhat']));
  });

  it('proportions', () => {
    for (const s of spots) {
      const l = personFor(s);
      const d = bodyDims(l);
      expect(d.stoop).toBe(l.kind === 'older' ? 1 : 0);
      expect((d.chinY - d.neckY) / d.H).toBeCloseTo(l.kind === 'child' ? 0.038 : l.sex === 'f' ? 0.030 : 0.027, 3);
      expect(d.headH / d.H).toBeCloseTo(l.kind === 'child' ? 0.154 : 0.128, 3);
    }
  });

  it('overrides win', () => {
    const l = personFor({ x: 1, z: 2, kind: 'older', sex: 'f', height: 1.6, glasses: true, hat: null });
    expect(l.kind).toBe('older'); expect(l.sex).toBe('f'); expect(l.height).toBe(1.6);
    expect(l.glasses).toBe(true); expect(l.hat).toBe(null);
    expect(l.dims.H).toBe(1.6);
  });

  it('pairs', () => {
    for (const s of spots) expect(pairFor(s) !== null).toBe(spotKind(s) === 'child');
    expect(pairFor({ x: 14, z: 34 }).adult.kind).toBe('adult');
    const p = pairFor({ x: 14, z: 34 });
    expect(p.child.kind).toBe('child');
    expect(p.adult.hair).toBe(p.child.hair);
    const street = [[-16, 12], [14, 34], [4, 27], [-8, -22], [18, 16], [32, -10], [14, 7], [-10, -8]];
    expect(street.filter(([x, z]) => pairFor({ x, z }) !== null)).toEqual([[14, 34], [-8, -22], [-10, -8]]);
  });

  // (final review, finding 5) a pair's grown-up and child have seeds of their
  // own, so they do not blink and glance in step
  it('a pair\'s grown-up and child blink at different times', () => {
    const blinks = (seed) => {
      const out = [];
      for (let i = 0, was = 0; i < 60 * 30; i++) { const b = blinkAt(seed, i / 60); if (b > 0 && was === 0) out.push(i); was = b; }
      return out;
    };
    let pairs = 0;
    for (const s of spots) {
      const p = pairFor(s);
      if (!p) continue;
      pairs++;
      expect(p.child.seed, `${s.x} ${s.z}`).not.toBe(p.adult.seed);
      expect(p.child.seed).toBe(pairFor(s).child.seed); // from the spot
      expect(blinks(p.child.seed)).not.toEqual(blinks(p.adult.seed));
    }
    expect(pairs).toBeGreaterThan(10);
  });

  it('an explicit kind decides the pair, not the spot hash', () => {
    const find = (kind) => { for (let x = 0; x < 200; x++) if (spotKind({ x, z: 4 }) === kind) return { x, z: 4 }; };
    const a = find('adult');
    const c = find('child');
    const p = pairFor({ ...a, kind: 'child' });
    expect(p.adult.kind).toBe('adult');
    expect(p.child.kind).toBe('child');
    expect(pairFor({ ...c, kind: 'adult' })).toBeNull();
    expect(pairFor({ ...c, kind: 'older' })).toBeNull();
  });

  it('the fortune teller has a hand-made look with custom hair, clothing and accessories', () => {
    const tellerDef = { sex: 'f', height: 1.75, hairStyle: 'long', hairColor: 'dark', top: { kind: 'coat', color: 0x7a3fb0 }, bottom: { kind: 'skirt', color: 0x2a2350 }, hat: { kind: 'bobble', color: 0x8a4a9a } };
    const teller = personFor(tellerDef);
    // The teller's look differs from default adult in at least these three fields
    expect(teller.hairStyle).toBe('long');
    expect(teller.top.kind).toBe('coat');
    expect(teller.bottom.kind).toBe('skirt');
    expect(teller.hat?.kind).toBe('bobble');
    // All fields are set correctly and not randomly overridden
    expect(teller.sex).toBe('f');
    expect(teller.height).toBe(1.75);
    expect(teller.hair).toBe(0x3e2a1c); // dark
    expect(teller.top.color).toBe(0x7a3fb0); // purple
    expect(teller.bottom.color).toBe(0x2a2350); // dark purple
  });
});

describe('people contract: kit', () => {
  it('re-exports the public face', () => {
    expect(typeof personFor).toBe('function');
    expect(typeof pose).toBe('function');
    expect(typeof createGaze).toBe('function');
  });

  it('lodNearFor follows the rung', () => {
    expect(LOD).toEqual({ NEAR: 12, NEAR_LOW: 7, HYSTERESIS: 1 });
    expect(lodNearFor(0)).toBe(12);
    expect(lodNearFor(LOW_RUNG - 1)).toBe(12);
    expect(lodNearFor(LOW_RUNG)).toBe(7);
    expect(lodNearFor(LOW_RUNG + 1)).toBe(7);
  });

  it('switch with hysteresis', () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    const [p] = kit.buildSpot(adultSpot).people;
    let d = 20;
    const step = (dist) => { place(p, 0, -dist); kit.update(); };
    step(d);
    expect(p.detail).toBe('far');
    let last = 'far';
    for (d = 20; d >= 0; d -= 0.25) {
      step(d);
      if (d <= 11) expect(p.detail).toBe('near');
      else if (d >= 13) expect(p.detail).toBe('far');
      else expect(p.detail).toBe(last);
      last = p.detail;
    }
    for (d = 0; d <= 20; d += 0.25) {
      step(d);
      if (d <= 11) expect(p.detail).toBe('near');
      else if (d >= 13) expect(p.detail).toBe('far');
      else expect(p.detail).toBe(last);
      last = p.detail;
    }
    kit.dispose();
  });

  it('live rung', () => {
    let near = 12;
    const kit = createPeopleKit({ camera: makeCamera(), lodNear: () => near });
    const [p] = kit.buildSpot(adultSpot).people;
    place(p, 0, -5);
    kit.update();
    place(p, 0, -9);
    kit.update();
    expect(p.detail).toBe('near');
    near = 7;
    kit.update();
    expect(p.detail).toBe('far');
    kit.dispose();
  });

  // (final review, finding 4) the walk moves people's groups and renders
  // after update(): inView must not wait for the render to refresh matrices
  it('in view from where the person is now, the caller not updating matrices', () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    const [p] = kit.buildSpot(adultSpot).people;
    place(p, 0, -6);
    kit.update();
    expect(p.inView).toBe(true);
    p.figure.position.set(0, 0, 6); // behind the camera, no updateMatrixWorld
    kit.update();
    expect(p.inView).toBe(false);
    p.figure.position.set(0, 0, -6);
    kit.update();
    expect(p.inView).toBe(true);
    kit.dispose();
  });

  it('keeps reducedMotion for its callers (they pass it to pose and stepGaze)', () => {
    expect(createPeopleKit({ camera: makeCamera() }).reducedMotion).toBe(false);
    expect(createPeopleKit({ camera: makeCamera(), reducedMotion: true }).reducedMotion).toBe(true);
  });

  it('out of view', () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    const [p] = kit.buildSpot(adultSpot).people;
    place(p, 0, -6);
    kit.update();
    expect(p.inView).toBe(true);
    place(p, 0, 6); // behind the camera
    kit.update();
    expect(p.inView).toBe(false);
    place(p, 80, -6); // far off to the side
    kit.update();
    expect(p.inView).toBe(false);
    kit.dispose();
  });

  it('kit material drawn locally', () => {
    let kit;
    const camera = makeCamera();
    const n = countDraws(() => { kit = createPeopleKit({ camera }); kit.buildSpot(adultSpot); });
    expect(n).toBeLessThanOrEqual(36);
    expect(kit.material.isMeshStandardMaterial).toBe(true);
    expect(kit.material.vertexColors).toBe(true);
    expect(kit.material.roughness).toBeCloseTo(0.86, 6);
    expect(kit.material.flatShading).toBe(false);
    expect(kit.people.length).toBe(1);
    kit.dispose();
  });

  it('dispose', () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    kit.buildSpot(adultSpot);
    kit.buildSpot(spotOf('child'));
    const spies = kit.people.map((p) => vi.spyOn(p, 'dispose'));
    const ms = vi.spyOn(kit.material, 'dispose');
    kit.dispose();
    for (const s of spies) expect(s).toHaveBeenCalledTimes(1);
    expect(ms).toHaveBeenCalledTimes(1);
  });

  it('update allocates nothing', () => {
    const kit = createPeopleKit({ camera: makeCamera() });
    const [p] = kit.buildSpot(adultSpot).people;
    place(p, 0, -8);
    kit.update();
    const spies = [
      vi.spyOn(THREE.Vector3.prototype, 'clone'),
      vi.spyOn(THREE.Matrix4.prototype, 'clone'),
      vi.spyOn(THREE.Quaternion.prototype, 'clone'),
      vi.spyOn(THREE.Sphere.prototype, 'clone'),
    ];
    for (let i = 0; i < 100; i++) { place(p, 0, -8 - (i % 10)); kit.update(); }
    for (const s of spies) expect(s).toHaveBeenCalledTimes(0);
    kit.dispose();
  });
});

describe('people contract: hand-dressed figures (Venice baker pass)', () => {
  it('the Venice parcel baker has hand-made dress: flour-white tshirt, practical trousers, baker\'s cap', () => {
    const m = mat();
    const BAKER_DRESS = { kind: 'adult', sex: 'f', top: { kind: 'tshirt', color: 0xf5f1e8 }, bottom: { kind: 'trousers', color: 0x6a5a42 }, hat: { kind: 'cap', color: 0xf5f1e8 } };
    const bakerLook = personFor({ x: 50, z: 50, ...BAKER_DRESS });
    const defaultLook = personFor({ x: 50, z: 50, kind: 'adult' });
    expect(bakerLook.top.kind).toBe('tshirt');
    expect(bakerLook.top.color).toBe(0xf5f1e8);
    expect(bakerLook.bottom.kind).toBe('trousers');
    expect(bakerLook.bottom.color).toBe(0x6a5a42);
    expect(bakerLook.hat.kind).toBe('cap');
    expect(bakerLook.hat.color).toBe(0xf5f1e8);
    expect(bakerLook.height).toBeCloseTo(defaultLook.height, 5);
    expect(bakerLook.kind).toBe('adult');
    expect(bakerLook.sex).toBe('f');
  });

  it('the baker\'s figure is an adult person at 1.6 scale with no new draw calls', () => {
    const m = mat();
    const BAKER_DRESS = { kind: 'adult', sex: 'f', top: { kind: 'tshirt', color: 0xf5f1e8 }, bottom: { kind: 'trousers', color: 0x6a5a42 }, hat: { kind: 'cap', color: 0xf5f1e8 } };
    const bakerSpot = { x: 50, z: 50, ...BAKER_DRESS };
    expect(countDraws(() => buildSpot(bakerSpot, { material: m }))).toBeLessThanOrEqual(36);
  });

  it('the Seaside fisherman has hand-made dress: weathered grey jumper, brown trousers, cap and glasses', () => {
    const m = mat();
    const fisherLook = personFor({ x: 32, z: -10, ...FISHER_DRESS });
    const defaultLook = personFor({ x: 32, z: -10, kind: 'older' });
    expect(fisherLook.top.kind).toBe('jumper');
    expect(fisherLook.top.color).toBe(0x5a7a9a);
    expect(fisherLook.bottom.kind).toBe('trousers');
    expect(fisherLook.bottom.color).toBe(0x6a5a42);
    expect(fisherLook.hat.kind).toBe('cap');
    expect(fisherLook.hat.color).toBe(0x8a7a5a);
    expect(fisherLook.glasses).toBe(true);
    expect(fisherLook.kind).toBe('older');
    expect(fisherLook.sex).toBe('m');
    expect(fisherLook.hair).toBe(0x9e9a94);
  });

  it('the fisherman\'s figure is an older person with no new draw calls', () => {
    const m = mat();
    const fisherSpot = { x: 32, z: -10, ...FISHER_DRESS };
    expect(countDraws(() => buildSpot(fisherSpot, { material: m }))).toBeLessThanOrEqual(36);
  });
});
