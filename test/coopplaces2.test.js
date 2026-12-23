// Couch play in the older dev places: the Secret Garden, Upstairs, the Playroom and Skyreach (where cat two, which cannot
// glide, is carried across with cat one).
import { describe, it, expect } from 'vitest';
import { stubCanvasDocument } from './helpers/canvas.js';

stubCanvasDocument({ pointerLock: true, measureText: 10 });
const { placeSuite } = await import('./helpers/couchplace.js');
const { loadSeat } = await import('../src/coop/seats.js');
const { PAD_A, PAD_B } = await import('../src/world/skyreachplan.js');

placeSuite({ id: 'garden', build: (await import('../src/world/garden.js')).build });
placeSuite({ id: 'upstairs', build: (await import('../src/world/upstairs.js')).build, minCells: 250 }); // a landing and a room: small places
placeSuite({ id: 'playroom', build: (await import('../src/world/playroom.js')).build, minCells: 250 });
const sky = placeSuite({ id: 'skyreach', build: (await import('../src/world/skyreach.js')).build });

describe('couch play: the Skyreach glide', () => {
  it('cat two is carried across with cat one and set down beside it on the far island', async () => {
    const { r, s } = sky.start(PAD_A);
    await loadSeat('skyreach', { session: () => s }); // the seat's chunk, as the join fetches it
    await new Promise((done) => { setTimeout(done, 20); });
    s.traversal = { busy: true, update() {}, late() {} };
    s.hopLift = 3;
    for (let f = 1; f <= 60; f++) {
      s.cat.position.set(PAD_A.x + ((PAD_B.x + 4 - PAD_A.x) * f) / 60, 0, 0);
      r.tick(1);
    }
    const two = () => r.two().group.position;
    expect(Math.hypot(two().x - s.cat.position.x, two().z - s.cat.position.z)).toBeLessThan(2);
    s.traversal.busy = false;
    s.hopLift = 0;
    r.tick(30);
    expect(two().x).toBeGreaterThan(PAD_B.x - 2); // on island B, not back across the gap
    expect(Math.hypot(two().x - s.cat.position.x, two().z - s.cat.position.z)).toBeLessThan(5);
  });
});
