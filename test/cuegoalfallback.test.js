// A goal place hides its own ring or column because the Pillar is there, not because the switch is on (docs/reviews/2026-12-10-cue-softfail.md, finding 4):
// with cuegoallive.js failing to download each caller keeps its old mark and the failure is noted once; once the mark is in, the old one hides as before.
import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import * as THREE from 'three';
import { stubCanvasDocument } from './helpers/canvas.js';
import { memoryStorage } from './helpers/storage.js';

// (a plain synchronous throw: with an async factory vitest hands a second, concurrent import the real module)
vi.mock('../src/cuegoallive.js', () => { throw new Error('offline'); });
stubCanvasDocument();

const { setCuesForced } = await import('../src/cues.js');
const { goalPillar, loadMarks } = await import('../src/cuegoal.js');
const { diagnostics } = await import('../src/diagnostics.js');
const { bus } = await import('../src/events.js');
const { createProgression } = await import('../src/progression.js');
const { createDiscoveryLog } = await import('../src/discoveries.js');
const J = await import('../src/world/moonjob.js');
const moon = await import('../src/world/moon.js');
const { createGreenhouseGuideLive } = await import('../src/world/greenhouseguidelive.js');
await import('../src/world/treehousewords.js');
await import('../src/world/junglewords.js');
await import('../src/world/reefwords.js');
const { createNutmeg } = await import('../src/world/treehouselife.js');
const { createMossy } = await import('../src/world/junglelife.js');
const { createMarlo } = await import('../src/world/reefmarlo.js');
const { createHousewarming } = await import('../src/world/reefhouse.js');
const { createDeepHelp } = await import('../src/placestory/longdry/deep.js');

beforeEach(() => setCuesForced(true));
afterEach(() => setCuesForced(null));
const settle = () => vi.dynamicImportSettled();

/** Each caller: make it, step it until its goal is on show, and say whether its own old mark is drawn. */
const named = (scene, n) => scene.getObjectByName(n);
const sess = () => ({ cat: { rotation: { y: 0 } }, goals: null, pounceTime: 0, perched: null, fx: { burst() {} } });
const progress = (key, rec) => { const p = createProgression(memoryStorage()); p.state[key] = { ...p.state[key], ...rec }; return p; };

function moonRig(moonRec, visits = 0) {
  const progression = progress('moon', moonRec);
  const scene = new THREE.Scene();
  const area = moon.build(scene);
  const log = createDiscoveryLog(progression);
  log.startWalk();
  const life = area.life({ scene, ground: area.ground, audio: null, log, progression, reducedMotion: false, tier: { name: 'high' }, visits, clock: () => 250 });
  const camera = new THREE.PerspectiveCamera();
  const session = { ...sess(), cat: new THREE.Object3D(), idleTime: 0, collectibleMeshes: new Map() };
  const cat = { x: 0, y: 0, z: 45 };
  let t = 0;
  return { scene, life, step: () => { for (let i = 0; i < 15; i++) { t += 1 / 30; life.update(1 / 30, t, cat, camera, session); } } };
}
const roundsVisit = () => { for (let v = 0; v < 500; v++) if (J.planMoonJob(undefined, v).kind === 'rounds') return v; throw new Error('no rounds walk'); };

function meowRig(create, key, ring) {
  const scene = new THREE.Scene();
  const life = create({ scene, progression: progress(key, { step: 1 }), reducedMotion: false });
  const cat = { x: 0, y: 0, z: 30 };
  const step = () => { bus.emit('tip:did', { id: 'call' }); for (let i = 0; i < 4; i++) life.update(0.05, i * 0.05, cat, null, sess(), 0); };
  // (the Pillar takes the first 20 points of the ring; the trail of motes stays)
  return { step, old: () => named(scene, ring).geometry.drawRange.start === 0, dispose: () => life.dispose() };
}

const CALLERS = {
  "the Moon's goal column": () => {
    const r = moonRig({ step: 1 });
    return { step: r.step, old: () => named(r.scene, 'moon:goalshaft').visible, dispose: () => r.life.dispose() }; // (the ring only draws near the goal; both go together)
  },
  "Dot's next post": () => {
    const r = moonRig({ step: 8, cells: 3, stamp: 0, scope: 3 }, roundsVisit());
    Object.defineProperty(r.life.rover, 'state', { get: () => ({ riding: false, seat: 0, x: 0, z: 0, yaw: 0 }) });
    return { step: r.step, old: () => named(r.scene, 'moon:jobmarker').visible, dispose: () => r.life.dispose() };
  },
  "the Greenhouse's ring": () => {
    const scene = new THREE.Scene();
    const life = { state: { seeds: 0, seedState: 'looking', held: false, watered: 0, allWatered: false }, meshes: { packets: [], clouds: [] } };
    const guide = createGreenhouseGuideLive({ scene, life, reducedMotion: false, doc: null });
    return { step: () => { for (let i = 0; i < 4; i++) guide.update(0.5, i, { x: 0, z: 14 }, null); }, old: () => named(scene, 'ghGoalRing').visible, dispose: () => guide.dispose() };
  },
  "the Treehouse's meow ring": () => meowRig(createNutmeg, 'treehouse', 'treehouse:meowRing'),
  "the Jungle's meow ring": () => meowRig(createMossy, 'jungle', 'jungle:meowRing'),
  "Marlo's meow ring": () => meowRig(createMarlo, 'reef', 'reef:meowRing'),
  "the next lantern's column": () => {
    const scene = new THREE.Scene();
    const progression = progress('reef', { step: 5, shells: 7 });
    const marlo = createMarlo({ scene, progression, reducedMotion: false });
    const house = createHousewarming({ scene, marlo, progression, log: createDiscoveryLog(progression), reducedMotion: false, send: () => {} });
    return {
      step: () => { for (let i = 0; i < 4; i++) house.update(0.05, i * 0.05, { x: 0, y: 0, z: 30 }, null, sess()); },
      old: () => [0, 1, 2].some((i) => named(scene, `reef:lanternlight${i}`).visible),
      dispose: () => { house.dispose(); marlo.dispose(); },
    };
  },
  "the stepping stones' arrow": () => {
    const scene = new THREE.Scene();
    const stones = new THREE.Mesh(new THREE.BoxGeometry(8, 0.1, 1.5));
    stones.name = 'steppingStones';
    scene.add(stones);
    const host = { scene, session: {}, ground: { y: () => 0 }, progression: { state: {} }, areaData: { waters: [] }, add: (o) => { scene.add(o); return o; }, say: () => {} };
    const help = createDeepHelp(host, { early: true });
    return { step: () => help.update(0.1, { x: 1, z: 1 }, true), old: () => named(scene, 'longdry:mark-stones').visible, dispose: () => help.dispose() };
  },
};

describe("the Pillar's code does not download", () => {
  it('goalPillar says it is not up, and notes the failure once however many places ask', async () => {
    const before = diagnostics.total;
    const marks = [goalPillar(new THREE.Scene()), goalPillar(new THREE.Scene()), goalPillar(new THREE.Scene())];
    await settle();
    expect(marks.map((m) => [m.up, m.shown])).toEqual([[false, false], [false, false], [false, false]]);
    expect(diagnostics.total - before).toBe(1);
  });

  it.each(Object.keys(CALLERS))('%s stays on show', async (name) => {
    const rig = CALLERS[name]();
    rig.step();
    expect(rig.old(), 'while it loads').toBe(true);
    await settle();
    rig.step();
    expect(rig.old(), 'after the failure').toBe(true);
    rig.dispose();
  });
});

describe('back on line, the Pillar stands and the old mark hides as before', () => {
  it.each(Object.keys(CALLERS))('%s', async (name) => {
    vi.doUnmock('../src/cuegoallive.js');
    await loadMarks();
    const rig = CALLERS[name]();
    await settle();
    rig.step();
    expect(rig.old()).toBe(false);
    rig.dispose();
  });
});
