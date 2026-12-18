// The Seaside's bathers (src/world/seasidefolk.js): swimwear, poses, the ball, the rungs.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument();

const { createSeasideFolk, NO_FOLK } = await import('../src/world/seasidefolk.js');
const { createSeasideLife } = await import('../src/world/seasidelife.js');
const { createPeopleKit } = await import('../src/people/index.js');
const plan = await import('../src/world/seasideplan.js');

const make = (opts = {}) => createSeasideFolk({ people: createPeopleKit, lodNear: () => 12, ...opts });
const world = (f) => { const v = new THREE.Vector3(); f.group.updateMatrixWorld(true); return (bone) => bone.getWorldPosition(v.set(0, 0, 0)).clone(); };

describe('seaside folk', () => {
  it('is nobody without a people factory', () => {
    expect(createSeasideFolk({})).toBe(NO_FOLK);
    const life = createSeasideLife({});
    expect(life.folk).toBe(NO_FOLK);
    life.update(0.016, 1, { x: 0, z: 0 });
    life.dispose();
  });

  it('draws the whole plan on the top rung and fewer on LOW and LITE', () => {
    const counts = [0, 3, 5].map((rung) => { const f = make({ rung }); const n = f.figures.length; f.dispose(); return n; });
    expect(counts[0]).toBeGreaterThanOrEqual(9);
    expect(counts[1]).toBeLessThan(counts[0]);
    expect(counts[2]).toBeLessThan(counts[1]);
    expect(counts[2]).toBeGreaterThanOrEqual(3);
  });

  it('dresses them in swimwear: shorts, short sleeves, bare feet; the bare-chested top is skin', () => {
    const f = make();
    for (const fig of f.figures.filter((x) => x.role !== 'vendor')) {
      const look = fig.person.look;
      expect(look.bottom.kind, fig.id).toBe('shorts');
      expect(look.top.kind, fig.id).toBe('tshirt');
      expect(look.shoes, fig.id).toBe(look.skin);
    }
    const bare = plan.SEASIDE_FOLK.find((p) => p.bare);
    expect(f.figures.find((x) => x.id === bare.id).person.look.top.color).toBe(bare.skin);
    // kids are smaller than the grown-ups
    const kid = f.figures.find((x) => x.id === 'toss-child').person.look;
    const adult = f.figures.find((x) => x.id === 'toss-adult').person.look;
    expect(kid.kind).toBe('child');
    expect(kid.height).toBeLessThan(adult.height - 0.2);
    f.dispose();
  });

  it('puts a vendor behind each stand, in everyday clothes, and waves only when her cat is near', () => {
    const f = make();
    const vendors = f.figures.filter((x) => x.role === 'vendor');
    expect(vendors).toHaveLength(2);
    for (const v of vendors) expect(v.person.look.top.kind).toBe('tshirt');
    const arm = (v) => v.person.bones.upperArmR.rotation.z;
    const rest = arm(vendors[0]);
    f.update(0.016, 1, { x: 0, z: 0 });
    for (let i = 0; i < 40; i++) f.update(0.05, 2 + i * 0.05, vendors[0].group.position.clone().add(new THREE.Vector3(3, 0, 0)));
    expect(Math.abs(arm(vendors[0]) - rest)).toBeGreaterThan(0.2);
    expect(vendors[0].group.position.x).toBeCloseTo(plan.SEASIDE_VENDORS[0].vendorAt.x, 5);
    f.dispose();
  });

  it('sits with the legs out in front and the seat low; kneels with a knee near the ground', () => {
    const f = make();
    const sitter = f.figures.find((x) => x.id === 'sit-a');
    sitter.group.rotation.y = 0;
    sitter.group.position.set(0, 0, 0);
    sitter.group.updateMatrixWorld(true);
    const at = (n) => sitter.person.bones[n].getWorldPosition(new THREE.Vector3());
    // the group's front is +z: the feet are in front of the hips, close to the ground, and the hips are low
    expect(at('footL').z - at('pelvis').z).toBeGreaterThan(0.4);
    expect(at('footL').y).toBeLessThan(0.35);
    expect(at('pelvis').y).toBeLessThan(0.3);
    expect(at('head').y).toBeGreaterThan(0.6);
    const kneeler = f.figures.find((x) => x.id === 'kneel-kid');
    kneeler.group.updateMatrixWorld(true);
    const lows = ['kneeL', 'kneeR', 'shinL', 'shinR'].filter((n) => kneeler.person.bones[n]).map((n) => kneeler.person.bones[n].getWorldPosition(new THREE.Vector3()).y);
    expect(Math.min(...lows)).toBeLessThan(0.3);
    f.dispose();
  });

  it('throws the beach ball between the two, on an arc that is a pure function of time', () => {
    const f = make();
    expect(f.ball).toBeTruthy();
    const at = (t) => { f.update(0.016, t, { x: 0, z: 0 }); return f.ball.position.clone(); };
    const a = at(0.65); const b = at(0.65);
    expect(a.equals(b)).toBe(true);
    const mid = at(TOSS_MID());
    expect(mid.y).toBeGreaterThan(at(0).y + 0.5);
    f.dispose();
    const still = make({ reducedMotion: true });
    const p0 = still.ball.position.clone();
    still.update(0.016, 5, { x: 0, z: 0 });
    expect(still.ball.position.equals(p0)).toBe(true);
    still.dispose();
  });

  it('makes them without touching Math.random, and frees everything on dispose', () => {
    const real = Math.random; let draws = 0;
    Math.random = () => { draws++; return real(); };
    try {
      const f = make();
      f.update(0.016, 1, { x: 8, z: 0 });
      f.dispose();
      f.dispose();
    } finally { Math.random = real; }
    expect(draws).toBe(0);
  });

  it('never moves a bather toward her cat: positions are fixed while she walks past', () => {
    const f = make();
    const before = f.figures.map((x) => x.group.position.clone());
    for (let i = 0; i < 40; i++) f.update(0.05, i * 0.05, { x: 9 + i * 0.1, z: -3 });
    f.figures.forEach((x, i) => expect(x.group.position.equals(before[i])).toBe(true));
    f.dispose();
  });
});

// ---- the people pass: variety in clothes and pose, each on their own beat ----
describe('seaside folk: variety', () => {
  const rotations = (f) => f.figures.map((x) => Object.values(x.person.bones).flatMap((b) => [b.rotation.x, b.rotation.y, b.rotation.z]));
  const wanted = () => [
    ...plan.SEASIDE_FOLK.map((e) => ({ id: e.id, x: e.x, z: e.z })),
    ...plan.SEASIDE_FOLK.filter((e) => e.adultAt).map((e) => ({ id: `${e.id}-adult`, x: e.adultAt.x, z: e.adultAt.z })),
    ...plan.SEASIDE_VENDORS.map((v) => ({ id: `${v.id}-vendor`, x: v.vendorAt.x, z: v.vendorAt.z })),
  ];

  it('keeps the same people at the same spots, as the plan has them', () => {
    const f = make();
    const have = f.figures.map((x) => ({ id: x.id, x: x.x, z: x.z }));
    expect(have).toHaveLength(wanted().length);
    for (const w of wanted()) expect(have.find((h) => h.id === w.id), w.id).toMatchObject({ x: w.x, z: w.z });
    for (const x of f.figures) expect(x.group.position.x).toBe(x.x);
    f.dispose();
  });

  it('never dresses two neighbours alike: no two next to each other share both top and bottom colour', () => {
    const f = make();
    const swim = f.figures.filter((x) => x.role !== 'vendor');
    const same = (a, b) => a.person.look.top.color === b.person.look.top.color && a.person.look.bottom.color === b.person.look.bottom.color;
    for (let i = 1; i < swim.length; i++) expect(same(swim[i - 1], swim[i]), `${swim[i - 1].id} / ${swim[i].id}`).toBe(false);
    for (const a of swim) {
      const near = swim.filter((b) => b !== a && Math.hypot(a.x - b.x, a.z - b.z) < 4);
      for (const b of near) expect(same(a, b), `${a.id} / ${b.id}`).toBe(false);
    }
    f.dispose();
  });

  it('draws at least five different poses across the beach, and the ball players differ in the arms', () => {
    const f = make();
    expect(new Set(f.figures.map((x) => x.pose)).size).toBeGreaterThanOrEqual(5);
    const [a, b] = f.figures.filter((x) => x.role === 'toss');
    f.update(0.016, 0.1, { x: 0, z: 0 });
    expect(a.pose).not.toBe(b.pose);
    const armR = (x) => [x.person.bones.upperArmR.rotation.x, x.person.bones.forearmR.rotation.x];
    expect(Math.abs(armR(a)[0] - armR(b)[0]) + Math.abs(armR(a)[1] - armR(b)[1])).toBeGreaterThan(0.5);
    f.dispose();
  });

  it('puts one hand to the brow of the one looking out to sea, and the reader and the digger on their own arms', () => {
    const f = make();
    for (let i = 0; i < 80; i++) f.update(0.1, 3 + i * 0.1, { x: 0, z: 0 });
    const hand = (id, side) => { const x = f.figures.find((q) => q.id === id); x.group.updateMatrixWorld(true); return { x, h: x.person.bones[`hand${side}`].getWorldPosition(new THREE.Vector3()), head: x.person.bones.head.getWorldPosition(new THREE.Vector3()) }; };
    const s = hand('edge-stand', 'R');
    expect(s.h.distanceTo(s.head)).toBeLessThan(0.4);
    const rest = hand('shore-stand', 'R');
    expect(rest.h.distanceTo(rest.head)).toBeGreaterThan(0.5);
    const dig = hand('sit-a', 'R'); const read = hand('sit-b', 'R');
    expect(dig.h.y).toBeLessThan(dig.head.y - 0.2);
    expect(read.h.distanceTo(read.head)).toBeLessThan(0.7);
    f.dispose();
  });

  it('gives the reader a book between both hands and the digger a hole under her hand, in one extra mesh', () => {
    const f = make();
    for (let i = 0; i < 80; i++) f.update(0.1, 3 + i * 0.1, { x: 0, z: 0 });
    f.group.updateMatrixWorld(true);
    const meshes = f.group.children.filter((c) => c.name === 'seasideFolkProps');
    expect(meshes.length).toBe(1);
    const props = /** @type {THREE.Mesh} */ (meshes[0]);
    expect(props.userData.noCast).toBe(true);
    const wp = (id, bone) => f.figures.find((q) => q.id === id).person.bones[bone].getWorldPosition(new THREE.Vector3());
    const pos = props.geometry.attributes.position;
    const nearest = (p) => { let m = Infinity; for (let i = 0; i < pos.count; i++) m = Math.min(m, p.distanceTo(new THREE.Vector3().fromBufferAttribute(pos, i))); return m; };
    const l = wp('sit-b', 'handL'); const r = wp('sit-b', 'handR');
    expect(nearest(l)).toBeLessThan(0.25); expect(nearest(r)).toBeLessThan(0.25); // both hands at the book
    expect(l.y).toBeLessThan(wp('sit-b', 'head').y); // at chest height, below the eyes
    const h = wp('sit-a', 'handR');
    expect(h.y - plan.footY(h.x, h.z)).toBeLessThan(0.2); // the scooping hand down at the sand, over the hole
    expect(nearest(new THREE.Vector3(h.x, plan.footY(h.x, h.z), h.z))).toBeLessThan(0.2);
    f.dispose();
    expect(f.group.parent).toBeNull();
  });

  it('gives each person their own beat: no two neighbours share an idle phase', () => {
    const f = make();
    const phases = f.figures.map((x) => x.person.look.seed);
    for (let i = 0; i < phases.length; i++) {
      expect(phases[i]).toBeGreaterThanOrEqual(0); expect(phases[i]).toBeLessThan(1);
      if (i) { const d = Math.abs(phases[i] - phases[i - 1]); expect(Math.min(d, 1 - d), f.figures[i].id).toBeGreaterThan(0.05); }
    }
    expect(new Set(phases).size).toBe(phases.length);
    const g = make();
    expect(g.figures.map((x) => x.person.look.seed)).toEqual(phases); // the same every time
    f.dispose(); g.dispose();
  });

  it('shifts weight over time, and not at all under reduced motion', () => {
    const f = make();
    const before = rotations(f);
    for (let i = 0; i < 60; i++) f.update(0.1, 5 + i * 0.1, { x: 0, z: 0 });
    expect(JSON.stringify(rotations(f))).not.toBe(JSON.stringify(before));
    f.dispose();
    const still = make({ reducedMotion: true });
    const a = rotations(still);
    for (let i = 0; i < 20; i++) still.update(0.1, 5 + i * 0.7, { x: 0, z: 0 });
    expect(rotations(still)).toEqual(a);
    expect(still.ball.position.y).toBeLessThan(2);
    still.dispose();
  });

  it('does not pose a figure further than FAR_POSE from her cat', () => {
    const f = make();
    const before = rotations(f);
    for (let i = 0; i < 20; i++) f.update(0.1, 5 + i * 0.7, { x: 300, z: 300 });
    expect(rotations(f)).toEqual(before);
    f.dispose();
  });
});

function TOSS_MID() { return 1.3; }
