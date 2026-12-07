import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { createNetEvents } from '../src/game/netevents.js';
import { TOGETHER_KEY, togetherAgreed, sharing } from '../src/game/together.js';
import { LINES } from '../src/coop/words.js';
import { readSource } from './helpers/readsrc.js';

// Walking together pays both cats: one find in a room is one payout for each cat, only while every member's build agrees.
const ME = 'me-0001', ROBIN = 'robin-0002', OLD = 'old-0003';
const mine = { playerId: ME, together: TOGETHER_KEY };
const robin = { playerId: ROBIN, together: TOGETHER_KEY };
const oldBuild = { playerId: OLD }; // sends no together key

function harness({ together = true } = {}) {
  const paid = [];
  const toasts = [];
  const log = { awardOnce: (type, key, label) => { if (paid.some((p) => p.key === key)) return 0; paid.push({ type, key, label }); return 5; } };
  const { applyRemoteEvent } = createNetEvents({ MP: 1, getCloud: () => null, getPsecret: () => null, log, hud: { toast: (t) => toasts.push(t) }, audio: {}, samples: { has: () => false }, catVoice() {}, applyGoalResult() {}, getPartner: () => null });
  const tippable = { id: 'tip-a', tipped: false, group: new THREE.Group() };
  const s = {
    playerId: ME, together,
    cat: { position: new THREE.Vector3() },
    remotes: { list: [{ playerId: ROBIN, petName: 'Robin' }] },
    scene: { remove() {} },
    collectibleMeshes: new Map([['c1', {}]]),
    areaData: { collectibles: [{ id: 'c1', x: 1, z: 1, label: 'a shiny thing' }] },
    tippables: { list: [tippable], tipById: (id) => { const e = tippable; if (id !== e.id || e.tipped) return false; e.tipped = true; return true; } },
    knockables: { list: [{ id: 'k1', kind: 'cup', group: new THREE.Group() }], knockById: () => true },
    scent: { digById: (id) => (id === 't1' ? { id: 't1', x: 1, z: 1 } : null) },
  };
  return { s, paid, toasts, apply: (ev) => applyRemoteEvent(s, { v: 1, id: ROBIN, ...ev }) };
}

describe('togetherAgreed', () => {
  it('is true for a room of this build, and for an empty one', () => {
    expect(togetherAgreed([mine, robin], ME)).toBe(true);
    expect(togetherAgreed([mine], ME)).toBe(true);
  });
  it('is false when any other member is an older build', () => {
    expect(togetherAgreed([mine, robin, oldBuild], ME)).toBe(false);
    expect(togetherAgreed([mine, oldBuild], ME)).toBe(false);
  });
});

describe('a co-walker find in a room that agrees pays this cat too', () => {
  it('collect, dig, tip and knock each pay once, with the same keys a local find uses', () => {
    const h = harness();
    h.apply({ type: 'collect', collectibleId: 'c1' });
    h.apply({ type: 'dig', treatId: 't1' });
    h.apply({ type: 'tip', tipId: 'tip-a' });
    h.apply({ type: 'knock', knockId: 'k1' });
    expect(h.paid.map((p) => p.key)).toEqual(['col-c1', 't1', 'tip-tip-a', 'knock-k1']);
    expect(h.toasts).toEqual([]); // no "got there first"
  });
  it('one find is one payout: an echo, or my own find too, pays nothing more', () => {
    const h = harness();
    h.apply({ type: 'collect', collectibleId: 'c1' });
    h.apply({ type: 'collect', collectibleId: 'c1' }); // the mesh is gone: a no-op
    h.apply({ type: 'tip', tipId: 'tip-a' });
    h.apply({ type: 'tip', tipId: 'tip-a' });
    expect(h.paid).toHaveLength(2);
  });
  it('an unknown id pays nothing', () => {
    const h = harness();
    h.apply({ type: 'collect', collectibleId: 'nope' });
    h.apply({ type: 'dig', treatId: 'nope' });
    h.apply({ type: 'tip', tipId: '__proto__' });
    expect(h.paid).toEqual([]);
  });
  it('a hidden visitor or a stranger pays nothing', () => {
    const h = harness();
    h.s.isBlocked = (id) => id === ROBIN;
    h.apply({ type: 'collect', collectibleId: 'c1' });
    expect(h.paid).toEqual([]);
    expect(sharing(h.s, { id: 'stranger', type: 'tip' })).toBe(false);
  });
});

describe('a room with an older build keeps the old first-come walk', () => {
  it('pays nothing and says who got there first', () => {
    const h = harness({ together: false });
    h.s.cat.position.set(1, 0, 1);
    h.apply({ type: 'collect', collectibleId: 'c1' });
    expect(h.paid).toEqual([]);
    expect(h.toasts).toEqual(['Robin got there first!']);
  });
});

describe('the couch tally and the wiring', () => {
  it('reads "together", never a split', () => {
    expect(LINES['coop.tally'](15)).toBe('Together you found 15 things!');
    expect(LINES['coop.tally'](1)).toBe('Together you found 1 thing!');
  });
  it('every room profile carries the key and every roster sync re-checks it', () => {
    expect(readSource('src/game/rooms.js')).toContain('together: TOGETHER_KEY');
    expect(readSource('src/game/walknet.js')).toContain('session.together = togetherAgreed(roster, session.playerId)');
  });
});
