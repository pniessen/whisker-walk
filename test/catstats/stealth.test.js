// Stealth in play (spec 7): how close the cat can get before little prey flees, and how slowly a sleeper wakes.
// One star is the game as it was; every further star only makes it easier.
import { describe, it, expect, vi } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from '../helpers/canvas.js';
import { memoryStorage } from '../helpers/storage.js';

stubCanvasDocument({ measureText: 10, pointerLock: true });

const { effectStars, noticeScale, STEALTH_PER_STAR } = await import('../../src/catstats/effects.js');
const { createCritters, PREY_NOTICE, PREY_NOTICE_STALKED, GOAT_NOTICE } = await import('../../src/critters.js');
const { createStalkErrand, SPOOK_R, QUIET_SPOOK_R, NEAR_R } = await import('../../src/errands/stalk.js');
const { createRoofsLife, STIR } = await import('../../src/roofslife.js');
const { ROOFS_SLEEPERS } = await import('../../src/world/roofsplan.js');
const { FLAT_GROUND } = await import('../../src/ground.js');
const { createDiscoveryLog } = await import('../../src/discoveries.js');
const { createProgression } = await import('../../src/progression.js');
const { PERSONALITIES } = await import('../../src/cat/brain.js');
const { costTo } = await import('../../src/catstats/stats.js');

const grow = (stealth) => ({ speed: 0, agility: 0, stealth, senses: 0, courage: 0, heart: 0 });

describe('the Stealth curve', () => {
  it('is the game as it was at one star, and for a stand-in cat with no stars', () => {
    for (const s of [undefined, null, {}, { stealth: 1 }, { stealth: 0 }, { stealth: -3 }]) expect(noticeScale(s)).toBe(1);
  });
  it('lets her this much nearer for each star above one, up to five', () => {
    expect(noticeScale({ stealth: 2 })).toBeCloseTo(1 - STEALTH_PER_STAR);
    expect(noticeScale({ stealth: 5 })).toBeCloseTo(1 - 4 * STEALTH_PER_STAR);
    expect(noticeScale({ stealth: 99 })).toBeCloseTo(noticeScale({ stealth: 5 }));
    expect(STEALTH_PER_STAR).toBeGreaterThanOrEqual(0.1);
    expect(STEALTH_PER_STAR).toBeLessThanOrEqual(0.15);
  });
  it('is read off the walked cat, growth included, and no cat is worse than before', () => {
    const p = createProgression(memoryStorage());
    for (const id of Object.keys(PERSONALITIES)) expect(noticeScale(effectStars(p.state, id, id)), id).toBeLessThanOrEqual(1);
    const state = { catStats: { siamese: { grow: grow(costTo(3)), skills: [] } } };
    expect(effectStars(state, 'siamese', 'siamese').stealth).toBeCloseTo(3);
  });
});

// The critters' update with a cat `d` metres from the one spawned thing, which stands at the origin.
function notices(type, d, { stars, stalking = false } = {}) {
  const def = { type, x: 0, z: 0, x2: 0, z2: 0 };
  const critters = createCritters(new THREE.Scene(), [def], { motionRng: () => 0, rng: () => 0.5 });
  const c = critters.list[0];
  const her = new THREE.Object3D();
  if (stars !== undefined) her.userData.stars = { stealth: stars };
  c.group.position.set(0, 0, 0);
  her.position.set(d, 0, 0);
  critters.markStalked(her.position, stalking);
  critters.update(1 / 60, 0, her.position, her.position, her);
  const out = c.fleeing;
  critters.dispose();
  return out;
}

describe('little prey', () => {
  it.each(['mouse', 'rat', 'squirrel', 'rabbit', 'frog'])('a %s notices a stealthy cat later', (type) => {
    const near = PREY_NOTICE * noticeScale({ stealth: 3 });
    expect(notices(type, PREY_NOTICE - 0.1)).toBe(true);
    expect(notices(type, PREY_NOTICE - 0.1, { stars: 1 })).toBe(true);
    expect(notices(type, PREY_NOTICE - 0.1, { stars: 3 })).toBe(false);
    expect(notices(type, near - 0.1, { stars: 3 })).toBe(true);
  });
  it('and a creeping one too', () => {
    const d = PREY_NOTICE_STALKED - 0.1;
    expect(notices('mouse', d, { stalking: true, stars: 1 })).toBe(true);
    expect(notices('mouse', d, { stalking: true, stars: 3 })).toBe(false);
  });
  it.each([['bird', 2.5], ['seagull', 3.5]])('a %s takes off later', (type, r) => {
    expect(notices(type, r - 0.1)).toBe(true);
    expect(notices(type, r - 0.1, { stars: 3 })).toBe(false);
    expect(notices(type, r * noticeScale({ stealth: 3 }) - 0.1, { stars: 3 })).toBe(true);
  });
  it('the Gorge goat is a sight to see, not prey: it bounds off as before', () => {
    expect(notices('goat', GOAT_NOTICE - 0.1, { stars: 5 })).toBe(true);
  });
});

describe('the stalking errand', () => {
  const AREA = { bounds: { minX: -40, maxX: 40, minZ: -40, maxZ: 40 }, colliders: [], waters: [] };
  const spook = (breed, stars) => {
    const cat = new THREE.Object3D();
    if (stars !== undefined) cat.userData.stars = { stealth: stars };
    const progression = createProgression(memoryStorage());
    return createStalkErrand({ scene: new THREE.Scene(), spot: { x: 0, z: 0, look: 'grass', to: { x: 8, z: 0 }, prey: 'mouse' }, ground: FLAT_GROUND, area: AREA, cat, log: createDiscoveryLog(progression), breed }).spook;
  };
  it('its prey lets a stealthy cat nearer; a Napper keeps her quiet start', () => {
    expect([spook('black'), spook('black', 1), spook('persian', 1)]).toEqual([SPOOK_R, SPOOK_R, QUIET_SPOOK_R]);
    expect(spook('black', 3)).toBeCloseTo(SPOOK_R * noticeScale({ stealth: 3 }));
    expect(spook('persian', 3)).toBeCloseTo(QUIET_SPOOK_R * noticeScale({ stealth: 3 }));
    expect(spook('persian', 5)).toBeGreaterThan(NEAR_R); // rushing can still send it off
  });
});

describe('a sleeping house cat on the Rooftops', () => {
  // seconds of her nose at a sill until it stirs
  function wakes(state) {
    const marks = new Set();
    const log = { count: (k) => (marks.has(k) ? 1 : 0), mark: vi.fn((k) => marks.add(k)) };
    const sleepers = ROOFS_SLEEPERS.map((s) => { const o = new THREE.Object3D(); o.position.set(s.x, s.y, s.z); return o; });
    const area = { skySunset: { top: 1, horizon: 2 }, skyDusk: { top: 3, horizon: 4 }, sleepers };
    const bg = { isTexture: true, dispose: vi.fn() };
    const l = createRoofsLife(area)({ scene: { background: bg, fog: null }, sun: { intensity: 1 }, fill: { intensity: 1 }, reducedMotion: true, log, progression: state ? { state } : undefined });
    const s = ROOFS_SLEEPERS[0];
    const at = { x: s.x + 0.8, y: s.y, z: s.z + 0.4 };
    let t = 0;
    while (!marks.size && t < 5) { l.update(0.05, 0, at); t += 0.05; }
    l.dispose();
    return t;
  }
  const walking = (stealth) => ({ equipped: { cat: 'siamese' }, catStats: { siamese: { grow: grow(costTo(stealth)), skills: [] } } });
  it('wakes as before for one star, and more slowly for a stealthy cat, but always wakes', () => {
    expect(wakes(null)).toBeCloseTo(STIR.sniff, 1);
    expect(wakes(walking(1))).toBeCloseTo(STIR.sniff, 1);
    expect(wakes(walking(5))).toBeCloseTo(STIR.sniff / noticeScale({ stealth: 5 }), 1);
  });
});
