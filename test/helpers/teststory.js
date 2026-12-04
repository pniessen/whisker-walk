// A tiny TEST-ONLY place story (docs/story-host.md), to prove the host: nothing in the game imports it. It lays a thing by
// the spawn, offers a prompt there, counts meows in a slot, takes the jump button when asked and opens one perch when told.
import * as THREE from 'three';

export const log = { starts: 0, updates: 0, disposed: 0, crash: false, host: /** @type {any} */ (null) };
export const SPOT = Object.freeze({ x: 1, z: 1 });
export const story = {
  start(host) {
    log.starts += 1;
    log.host = host;
    const prop = host.add(new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.1, 0.1), new THREE.MeshBasicMaterial()));
    prop.name = 'teststory-prop';
    host.addItem({ id: 'button', kind: 'ribbon', label: 'test button', x: SPOT.x + 3, z: SPOT.z });
    if (host.slot(0) === 1) host.hold('button');
    if (host.hasFlags(1)) host.addPerch({ x: 2, z: 2, y: 0.7, testStory: true }); // what it opened is back on every walk
    host.addCollider({ x: 40, z: 40, r: 0.1, testStory: true });
    const near = (p) => Math.hypot(p.x - SPOT.x, p.z - SPOT.z) < 1;
    return {
      update() { log.updates += 1; if (log.crash) throw new Error('teststory crash'); },
      prompt: (p) => (near(p) ? 'E — test the story' : null),
      interact() { if (host.advance(host.step() + 1) && host.step() >= 3) host.finish('the test story'); },
      meow() { host.setSlot(1, host.slot(1) + 1); },
      jump: () => near(host.cat.position),
      dispose() { log.disposed += 1; },
    };
  },
};

export const ROW = Object.freeze({
  module: 'test/helpers/teststory.js',
  load: () => import('./teststory.js'),
  quiet: ['market-cheese'],
  wear: [{ id: 'teststoryribbon', name: 'Test Ribbon', slot: 'collar', bit: 2 }],
  journal: { emoji: '🧪', title: 'A <Test> Story', line: (rec) => (rec.done ? 'Told.' : null) },
});
