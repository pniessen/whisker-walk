import { describe, it, expect, vi, beforeEach } from 'vitest';
import * as THREE from 'three';

// Reduced motion for the OTHER cats in a walk (strays, clan cats, ghost cats):
// every place that poses one hands animateCat the walk's value. A table over
// the callers' branches; the poses themselves are the animator's tests.

const calls = [];
vi.mock('../src/cat/animator.js', async (importOriginal) => {
  const real = await importOriginal();
  return { ...real, animateCat: (...a) => { calls.push(a); return real.animateCat(...a); } };
});
vi.mock('../src/metplayers.js', async (importOriginal) => ({
  ...await importOriginal(), deviceMetPlayers: () => new Set(), metOnly: (_met, ids) => ids,
}));

const { createStrayCats } = await import('../src/straycats.js');
const { createClanCats } = await import('../src/clancats.js');
const { createGhosts } = await import('../src/ghosts.js');
const { spawnGhosts } = await import('../src/game/walkghosts.js');
const { castFor, roamHomes } = await import('../src/clancast.js');
const { campLayout } = await import('../src/world/camp.js');
const { RANK_KEYS: K } = await import('../src/wordids.js');
const { mulberry32 } = await import('../src/rng.js');

const AREA = { bounds: { minX: -50, maxX: 50, minZ: -50, maxZ: 50 }, colliders: [] };
const scene = () => ({ add: () => {}, remove: () => {} });
const FAR = () => new THREE.Vector3(999, 0, 999);
const DT = 1 / 30;

// The last pose handed to this cat: [group, state, t, speed, reducedMotion].
const posed = (group) => calls.findLast((c) => c[0] === group);

beforeEach(() => { calls.length = 0; });

const STRAY_ROWS = [
  ['led (showing the way)', 'sniff', (s) => { s.lead = () => ({ pose: 'sniff', speed: 0 }); }],
  ['scurrying away', 'follow', (s) => { s.personality = 'shy'; return { catPos: s.group.position.clone().add(new THREE.Vector3(1, 0, 0)), opts: { catSpeed: 3 } }; }],
  ['greeting', 'requestPet', (s) => { s.state = 'greet'; s.timer = 3; }],
  ['cross', 'cross', (s) => { s.state = 'cross'; s.timer = 3; }],
  ['wandering or resting', 'sniff', (s) => { s.state = 'idle'; s.pose = 'sniff'; s.timer = 3; }],
];

function clan(reducedMotion) {
  return createClanCats(scene(), AREA, castFor('woods').slice(0, 16), {
    campLayout: campLayout('woods'), roamHomes: roamHomes('woods', AREA, () => true),
    isWalkable: () => true, roomSeed: 42, reducedMotion, areaId: 'woods',
  });
}
const roamer = (cats) => cats.list.find((c) => !c.camp && c.rank === K.warrior);
const kit = (cats) => cats.list.find((c) => c.rank === K.kit);
const beside = (c) => ({ position: c.group.position.clone().add(new THREE.Vector3(3, 0, 0)), rotation: { y: 0 } });

// [name, the pose, pick the cat and put it on that branch]
const CLAN_ROWS = [
  ['held by a place job', 'follow', (cats) => { const c = roamer(cats); c.group.userData.jobHeld = true; c.group.userData.jobSpeed = 1; return c; }],
  ['led (showing the way)', 'sniff', (cats) => { const c = roamer(cats); cats.setLead(c, () => ({ pose: 'sniff', speed: 0 })); return c; }],
  ['greeting', 'requestPet', (cats) => { const c = roamer(cats); cats.greet(c, FAR()); return c; }],
  ['sitting at a camp post', 'requestPet', (cats) => cats.list.find((c) => c.rank === K.leader)],
  ['patrol buddy walking', 'follow', (cats) => { const c = roamer(cats); cats.startBuddy(c, beside(c)); return c; }],
  ['patrol buddy stretching', 'stretch', (cats) => { const c = roamer(cats); cats.startBuddy(c, beside(c)); cats.markBeside(c); return c; }],
  ['walking home', 'follow', (cats) => { const c = roamer(cats); c.state = 'home'; c.trail = []; c.group.position.x += 3; return c; }],
  ['roaming a leg', 'follow', (cats) => { const c = roamer(cats); c.state = 'wander'; c.timer = 5; c.target = { x: c.group.position.x + 3, z: c.group.position.z }; return c; }],
  ['resting between legs', 'sniff', (cats) => { const c = roamer(cats); c.state = 'idle'; c.pose = 'sniff'; c.timer = 5; return c; }],
];

// Kits stop hopping with the switch on, so each side reaches different branches.
const KIT_ROWS = [
  ['a kit, switch on', true, 'requestPet', () => {}],
  ['a kit sitting, switch off', false, 'pounce', (c) => { c.timer = 5; }],
  ['a kit starting a hop, switch off', false, 'pounce', (c) => { c.timer = 0; }],
  ['a kit mid-hop, switch off', false, 'pounce', (c) => { c.state = 'hop'; c.hopT = 0; c.hopFrom = { x: 0, z: 0 }; c.hopTo = { x: 1, z: 0 }; }],
  ['a kit with no seat to swap to, switch off', false, 'pounce', (c) => { c.timer = 0; c.at = 40; }],
  ['a kit waiting for its partner, switch off', false, 'pounce', (c, cats) => {
    const p = cats.list.find((o) => o !== c && o.kitSeat === (c.kitSeat ^ 1));
    p.at = c.at ^ 1; p.state = 'hop'; p.hopFrom = p.hopTo = { x: 0, z: 0 }; p.hopT = 0; c.timer = 0;
  }],
];

const PROFILE = { playerId: 'p1', petName: 'Moss', breed: 'tabby', greets: 1 };
const GHOST_ROWS = [
  ['greeting', 'requestPet', (ghosts, g) => ghosts.greet(g, { x: 0, z: 0 })],
  ['wandering or resting', 'sniff', (_ghosts, g) => { g.pose = 'sniff'; g.timer = 3; }],
];

describe.each([true, false])('other cats are posed with the walk\'s reduced-motion value (%s)', (reducedMotion) => {
  it.each(STRAY_ROWS)('a stray %s', (_name, pose, arrange) => {
    const cats = createStrayCats(scene(), AREA, 1, mulberry32(7), { roomSeed: 7, reducedMotion });
    const s = cats.strays[0];
    const given = arrange(s) ?? {};
    calls.length = 0;
    cats.update(DT, 1, given.catPos ?? FAR(), given.opts ?? {});
    expect([posed(s.group)[1], posed(s.group)[4]]).toEqual([pose, reducedMotion]);
  });

  it.each(CLAN_ROWS)('a clan cat %s', (_name, pose, arrange) => {
    const cats = clan(reducedMotion);
    const c = arrange(cats);
    calls.length = 0;
    cats.update(DT, 1, FAR());
    expect([posed(c.group)[1], posed(c.group)[4]]).toEqual([pose, reducedMotion]);
  });

  it.each(GHOST_ROWS)('a ghost cat %s', (_name, pose, arrange) => {
    const ghosts = createGhosts(scene(), AREA, [PROFILE], mulberry32(3), { reducedMotion });
    const g = ghosts.list[0];
    arrange(ghosts, g);
    calls.length = 0;
    ghosts.update(DT, 1);
    expect([posed(g.group)[1], posed(g.group)[4]]).toEqual([pose, reducedMotion]);
  });

  it('the walk hands its value to the ghost cats it spawns', async () => {
    const createGhostsSpy = vi.fn(() => ({ list: [] }));
    const session = { reducedMotion, strayCats: { strays: [] }, scene: scene(), areaData: AREA, decals: { follow: () => {} } };
    const cloud = {
      fetchFriendships: async () => [{ a_id: 'me', b_id: 'p1', greets: 1 }],
      fetchProfiles: async () => [{ player_id: 'p1', pet_name: 'Moss', breed: 'tabby' }],
    };
    await spawnGhosts({
      getCloud: () => cloud, pid: 'me', sessionStore: { isCurrent: () => true }, blockList: { has: () => false },
      rollGhosts: (_rng, friends) => friends, createGhosts: createGhostsSpy,
    }, session);
    expect(createGhostsSpy.mock.calls[0][4].reducedMotion).toBe(reducedMotion);
  });
});

describe('kits', () => {
  it.each(KIT_ROWS)('%s', (_name, reducedMotion, pose, arrange) => {
    const cats = clan(reducedMotion);
    const c = kit(cats);
    arrange(c, cats);
    calls.length = 0;
    cats.update(DT, 1, FAR());
    expect([posed(c.group)[1], posed(c.group)[4]]).toEqual([pose, reducedMotion]);
  });
});

describe('with the switch on', () => {
  it('a walking stray\'s legs still walk', () => {
    const cats = createStrayCats(scene(), AREA, 1, mulberry32(7), { roomSeed: 7, reducedMotion: true });
    const s = cats.strays[0];
    s.personality = 'bold';
    s.state = 'wander';
    s.timer = 12;
    s.target = s.group.position.clone().add(new THREE.Vector3(s.group.position.x > 0 ? -8 : 8, 0, 0));
    const swung = new Set();
    for (let i = 0; i < 20; i++) {
      cats.update(DT, i * DT, FAR());
      swung.add(s.group.userData.parts.legs[0].rotation.x.toFixed(3));
    }
    expect(swung.size).toBeGreaterThan(5);
  });
});
