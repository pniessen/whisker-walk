// Couch play in Venice (?venice=1): the place checks every couch place gets (the humped bridges are its only levels), and cat two riding the gondola behind cat one, set down
// dry beside cat one when the ride ends.
import { describe, it, expect } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import * as P from '../src/world/veniceplan.js';

stubCanvasDocument({ pointerLock: true, measureText: 10 });
const { placeSuite } = await import('./helpers/couchplace.js');
const { loadVeniceStages } = await import('../src/world/venicestages.js');
await loadVeniceStages();
const { build } = await import('../src/world/venice.js');
const { loadSeat } = await import('../src/coop/seats.js');
const G = await import('../src/world/venicegondolaplan.js');
const { createGondolaLive } = await import('../src/world/venicegondola.js');

placeSuite({ id: 'venice', build });

describe('couch play: cat two on the gondola', () => {
  it('hops on beside cat one, rides, and lands dry beside cat one at the square', async () => {
    const player = () => ({ perchY: 0, inputActive: false, inputDirection: () => ({ x: 0, z: 0 }), halt() {} });
    const cat = new THREE.Object3D(), two = new THREE.Object3D(), p1 = player(), p2 = player();
    const q = G.LANDINGS[0].quay;
    cat.position.set(q.x, 0, q.z);
    two.position.set(q.x + 1, 0, q.z);
    const session = { cat, perched: null, perchHold: null, leaping: false, fair: { update() {}, late() {}, riding: null }, ground: { y: () => 0 } };
    const live = createGondolaLive({ scene: new THREE.Scene(), player: p1 });
    const seat = await loadSeat('venice', { life: live, session: () => session, say() {} });
    const tick = () => { const dt = 1 / 30; live.update(dt, 0, cat.position, new THREE.PerspectiveCamera(), session); session.fair.update(dt, 0, { cat, player: p1, session }); seat.carry(dt, two, p2); };
    tick();
    live.promptAt(cat.position);
    live.interact();
    for (let i = 0; i < 40 && !live.rider.riding; i++) tick();
    expect(seat.promptAt(two.position)).toBeTruthy();
    seat.interact();
    for (let i = 0; i < 60; i++) tick();
    expect(seat.riding).toBe(true);
    expect(Math.hypot(two.position.x - cat.position.x, two.position.z - cat.position.z)).toBeCloseTo(0.45, 2);
    for (let i = 0; i < 3600 && (live.rider.riding || seat.leaping || session.leaping); i++) tick();
    for (let i = 0; i < 40; i++) tick();
    expect(seat.riding).toBe(false);
    const dry = !P.WATERS.some((w) => two.position.x > w.minX && two.position.x < w.maxX && two.position.z > w.minZ && two.position.z < w.maxZ);
    expect(dry).toBe(true);
    expect(Math.hypot(two.position.x - cat.position.x, two.position.z - cat.position.z)).toBeLessThan(1.5);
    expect(p2.perchY).toBe(0);
    live.dispose();
  });
});
